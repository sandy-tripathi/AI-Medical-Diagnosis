import os
import tensorflow as tf
from tensorflow.keras.preprocessing.image import ImageDataGenerator
from tensorflow.keras.applications import MobileNetV2
from tensorflow.keras.applications.mobilenet_v2 import preprocess_input
from tensorflow.keras.layers import Dense, GlobalAveragePooling2D, Dropout, BatchNormalization
from tensorflow.keras.models import Model
from tensorflow.keras.callbacks import EarlyStopping, ModelCheckpoint, ReduceLROnPlateau
import numpy as np

# --- Configuration ---
IMG_SIZE = (224, 224)
BATCH_SIZE = 32

BASE_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "dataset", "skin_cancer"))

# The Kaggle dataset has a nested 'data/' folder — handle both structures
if os.path.exists(os.path.join(BASE_DIR, "data", "train")):
    TRAIN_DIR = os.path.join(BASE_DIR, "data", "train")
    TEST_DIR = os.path.join(BASE_DIR, "data", "test")
else:
    TRAIN_DIR = os.path.join(BASE_DIR, "train")
    TEST_DIR = os.path.join(BASE_DIR, "test")

MODEL_SAVE_PATH = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "models", "skin_model.h5"))

def create_model():
    base_model = MobileNetV2(weights='imagenet', include_top=False, input_shape=(IMG_SIZE[0], IMG_SIZE[1], 3))
    base_model.trainable = False

    x = base_model.output
    x = GlobalAveragePooling2D()(x)
    x = BatchNormalization()(x)
    x = Dense(256, activation='relu')(x)
    x = Dropout(0.5)(x)
    x = Dense(128, activation='relu')(x)
    x = Dropout(0.3)(x)
    predictions = Dense(1, activation='sigmoid')(x)

    model = Model(inputs=base_model.input, outputs=predictions)
    model.compile(optimizer=tf.keras.optimizers.Adam(learning_rate=0.001),
                  loss='binary_crossentropy',
                  metrics=['accuracy'])
    return model, base_model

def train():
    print(f"Train dir: {TRAIN_DIR}")
    print(f"Test dir:  {TEST_DIR}")

    if not os.path.exists(TRAIN_DIR):
        print(f"Dataset not found at {TRAIN_DIR}. Please run download_skin_data.py first.")
        return

    # Count samples
    num_benign = len(os.listdir(os.path.join(TRAIN_DIR, "benign")))
    num_malignant = len(os.listdir(os.path.join(TRAIN_DIR, "malignant")))
    total = num_benign + num_malignant
    print(f"Training samples — Benign: {num_benign}, Malignant: {num_malignant}, Total: {total}")

    # Stronger class weights to counter imbalance
    class_weight = {
        0: total / (2.0 * num_benign),
        1: total / (2.0 * num_malignant)
    }
    print(f"Class Weights: {class_weight}")

    print("\nSetting up Data Generators...")

    # Aggressive augmentation for skin images
    train_datagen = ImageDataGenerator(
        preprocessing_function=preprocess_input,
        rotation_range=40,
        zoom_range=0.25,
        width_shift_range=0.2,
        height_shift_range=0.2,
        shear_range=0.2,
        horizontal_flip=True,
        vertical_flip=True,
        brightness_range=[0.8, 1.2],
        fill_mode='nearest',
        validation_split=0.15  # Use 15% of training data for validation
    )

    val_datagen = ImageDataGenerator(
        preprocessing_function=preprocess_input,
        validation_split=0.15
    )

    train_generator = train_datagen.flow_from_directory(
        TRAIN_DIR,
        target_size=IMG_SIZE,
        batch_size=BATCH_SIZE,
        class_mode='binary',
        subset='training',
        shuffle=True,
        seed=42
    )

    val_generator = val_datagen.flow_from_directory(
        TRAIN_DIR,
        target_size=IMG_SIZE,
        batch_size=BATCH_SIZE,
        class_mode='binary',
        subset='validation',
        shuffle=False,
        seed=42
    )

    # Separate test generator for final evaluation
    test_datagen = ImageDataGenerator(preprocessing_function=preprocess_input)
    test_generator = test_datagen.flow_from_directory(
        TEST_DIR,
        target_size=IMG_SIZE,
        batch_size=BATCH_SIZE,
        class_mode='binary',
        shuffle=False
    )

    print(f"\nClass indices: {train_generator.class_indices}")

    print("\nBuilding Model...")
    model, base_model = create_model()

    # Callbacks
    early_stop = EarlyStopping(monitor='val_loss', patience=5, restore_best_weights=True, verbose=1)
    checkpoint = ModelCheckpoint(MODEL_SAVE_PATH, monitor='val_accuracy', save_best_only=True, verbose=1)
    reduce_lr = ReduceLROnPlateau(monitor='val_loss', factor=0.5, patience=2, min_lr=1e-7, verbose=1)

    # ═══ Phase 1: Train top layers (longer) ═══
    print("\n" + "="*60)
    print("Phase 1: Training Top Layers (10 epochs)...")
    print("="*60)
    model.fit(
        train_generator,
        epochs=10,
        validation_data=val_generator,
        callbacks=[early_stop, checkpoint, reduce_lr],
        class_weight=class_weight
    )

    # ═══ Phase 2: Fine-tune more layers ═══
    print("\n" + "="*60)
    print("Phase 2: Fine-Tuning (unfreezing last 80 layers)...")
    print("="*60)

    # Unfreeze more layers for deeper fine-tuning
    base_model.trainable = True
    fine_tune_at = max(0, len(base_model.layers) - 80)
    for layer in base_model.layers[:fine_tune_at]:
        layer.trainable = False

    trainable_count = sum(1 for layer in model.layers if layer.trainable)
    print(f"Trainable layers: {trainable_count} / {len(model.layers)}")

    model.compile(
        optimizer=tf.keras.optimizers.Adam(learning_rate=1e-5),
        loss='binary_crossentropy',
        metrics=['accuracy']
    )

    # Reset early stopping
    early_stop_ft = EarlyStopping(monitor='val_loss', patience=5, restore_best_weights=True, verbose=1)
    reduce_lr_ft = ReduceLROnPlateau(monitor='val_loss', factor=0.5, patience=2, min_lr=1e-7, verbose=1)

    model.fit(
        train_generator,
        epochs=15,
        validation_data=val_generator,
        callbacks=[early_stop_ft, checkpoint, reduce_lr_ft],
        class_weight=class_weight
    )

    # ═══ Final Evaluation on Test Set ═══
    print("\n" + "="*60)
    print("Final Evaluation on Test Set...")
    print("="*60)
    # Load the best saved model
    best_model = tf.keras.models.load_model(MODEL_SAVE_PATH)
    test_loss, test_acc = best_model.evaluate(test_generator)
    print(f"\nTest Accuracy: {test_acc*100:.2f}%")
    print(f"Test Loss: {test_loss:.4f}")

    # Per-class accuracy check
    predictions = best_model.predict(test_generator)
    pred_classes = (predictions > 0.5).astype(int).flatten()
    true_classes = test_generator.classes

    benign_mask = true_classes == 0
    malignant_mask = true_classes == 1

    benign_acc = np.mean(pred_classes[benign_mask] == true_classes[benign_mask])
    malignant_acc = np.mean(pred_classes[malignant_mask] == true_classes[malignant_mask])

    print(f"Benign Accuracy:    {benign_acc*100:.2f}%")
    print(f"Malignant Accuracy: {malignant_acc*100:.2f}%")

    print(f"\nTraining Complete! Model saved at: {MODEL_SAVE_PATH}")
    print(f"Class Indices: {train_generator.class_indices}")

if __name__ == "__main__":
    train()
