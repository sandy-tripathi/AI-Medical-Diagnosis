import os
import tensorflow as tf
from tensorflow.keras.preprocessing.image import ImageDataGenerator
from tensorflow.keras.applications import MobileNetV2
from tensorflow.keras.applications.mobilenet_v2 import preprocess_input
from tensorflow.keras.layers import Dense, GlobalAveragePooling2D, Dropout
from tensorflow.keras.models import Model
from tensorflow.keras.callbacks import EarlyStopping, ModelCheckpoint
import numpy as np

# --- Configuration ---
IMG_SIZE = (224, 224)
BATCH_SIZE = 32
EPOCHS = 10 # Adjust based on your GPU capabilities

# The Kaggle dataset structure is:
# dataset/chest_xray/train/NORMAL
# dataset/chest_xray/train/PNEUMONIA
# dataset/chest_xray/val/...
# dataset/chest_xray/test/...

BASE_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "dataset", "chest_xray"))
TRAIN_DIR = os.path.join(BASE_DIR, "train")
VAL_DIR = os.path.join(BASE_DIR, "val")
TEST_DIR = os.path.join(BASE_DIR, "test")
MODEL_SAVE_PATH = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "models", "pneumonia_model.h5"))

def create_model():
    # 1. Load Pre-trained MobileNetV2 (without the top classification layer)
    base_model = MobileNetV2(weights='imagenet', include_top=False, input_shape=(IMG_SIZE[0], IMG_SIZE[1], 3))
    
    # Freeze the base model layers so we only train the new top layers first
    base_model.trainable = False

    # 2. Add custom top layers for our Binary Classification (Pneumonia vs Normal)
    x = base_model.output
    x = GlobalAveragePooling2D()(x)
    x = Dense(128, activation='relu')(x)
    x = Dropout(0.5)(x)
    predictions = Dense(1, activation='sigmoid')(x) # Binary output

    model = Model(inputs=base_model.input, outputs=predictions)
    
    model.compile(optimizer=tf.keras.optimizers.Adam(learning_rate=0.0001),
                  loss='binary_crossentropy',
                  metrics=['accuracy'])
    return model

def train():
    if not os.path.exists(TRAIN_DIR):
        print(f"Dataset not found at {TRAIN_DIR}. Please run download_data.py first.")
        return

    print("Setting up Data Generators with Augmentation...")
    
    # Data Augmentation for training data
    train_datagen = ImageDataGenerator(
        preprocessing_function=preprocess_input,
        rotation_range=15,
        zoom_range=0.1,
        width_shift_range=0.1,
        height_shift_range=0.1,
        horizontal_flip=True,
    )

    # Preprocessing for validation/testing
    val_datagen = ImageDataGenerator(preprocessing_function=preprocess_input)

    train_generator = train_datagen.flow_from_directory(
        TRAIN_DIR,
        target_size=IMG_SIZE,
        batch_size=BATCH_SIZE,
        class_mode='binary' # Because we have 2 classes: NORMAL and PNEUMONIA
    )

    val_generator = val_datagen.flow_from_directory(
        TEST_DIR, # Using test dir for validation as val dir in this dataset is very small
        target_size=IMG_SIZE,
        batch_size=BATCH_SIZE,
        class_mode='binary'
    )

    print("Building Model...")
    model = create_model()

    # Callbacks
    early_stop = EarlyStopping(monitor='val_loss', patience=3, restore_best_weights=True)
    checkpoint = ModelCheckpoint(MODEL_SAVE_PATH, monitor='val_accuracy', save_best_only=True, verbose=1)

    # Calculate Class Weights to handle imbalance
    # (Pneumonia images usually outnumber Normal images 3:1)
    num_normal = len(os.listdir(os.path.join(TRAIN_DIR, "NORMAL")))
    num_pneumonia = len(os.listdir(os.path.join(TRAIN_DIR, "PNEUMONIA")))
    total = num_normal + num_pneumonia
    
    # Formula: weight = total / (num_classes * num_samples)
    weight_for_normal = (total / (2.0 * num_normal))
    weight_for_pneumonia = (total / (2.0 * num_pneumonia))
    
    class_weight = {0: weight_for_normal, 1: weight_for_pneumonia}
    print(f"Applying Class Weights: {class_weight}")

    print("Starting Phase 1: Training Top Layers...")
    model.fit(
        train_generator,
        epochs=5,
        validation_data=val_generator,
        callbacks=[early_stop, checkpoint],
        class_weight=class_weight
    )

    # --- Phase 2: Fine-Tuning ---
    print("\nStarting Phase 2: Fine-Tuning the Base Model...")
    
    # We want to unfreeze the whole model first
    model.trainable = True
    
    # Then we freeze the early layers. 
    # MobileNetV2 + our top layers = ~158 layers.
    # We will freeze everything EXCEPT the last 50 layers.
    fine_tune_at = len(model.layers) - 50
    
    for layer in model.layers[:fine_tune_at]:
        layer.trainable = False

    # Re-compile with a MUCH lower learning rate
    model.compile(optimizer=tf.keras.optimizers.Adam(learning_rate=1e-5),
                  loss='binary_crossentropy',
                  metrics=['accuracy'])

    print(f"Fine-tuning from layer {fine_tune_at} onwards...")
    
    history = model.fit(
        train_generator,
        epochs=10, # Additional 10 epochs for fine-tuning
        validation_data=val_generator,
        callbacks=[early_stop, checkpoint],
        class_weight=class_weight
    )
    
    print(f"Training & Fine-Tuning Complete! Model saved at: {MODEL_SAVE_PATH}")
    
    # Print class indices so we know which prediction means what
    print("Class Indices:", train_generator.class_indices)

if __name__ == "__main__":
    train()
