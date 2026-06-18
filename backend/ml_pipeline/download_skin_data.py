import os
import sys

def download_skin_dataset():
    """Download the Skin Cancer (Melanoma vs Benign) dataset from Kaggle."""
    kaggle_dir = os.path.expanduser("~/.kaggle")
    if not os.path.exists(os.path.join(kaggle_dir, "kaggle.json")):
        print("ERROR: Kaggle API credentials not found.")
        print(f"Place 'kaggle.json' in: {kaggle_dir}")
        sys.exit(1)

    dataset = "fanconic/skin-cancer-malignant-vs-benign"
    dest_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "dataset", "skin_cancer"))

    if os.path.exists(dest_dir) and len(os.listdir(dest_dir)) > 0:
        print(f"Dataset already exists at {dest_dir}. Skipping download.")
        return

    print(f"Downloading dataset '{dataset}' into '{dest_dir}'...")
    print("This is approximately 1.1GB, please wait...")

    try:
        import kaggle
        kaggle.api.authenticate()
        kaggle.api.dataset_download_cli(dataset, unzip=True, path=dest_dir)
        print("Download and unzip complete!")
    except Exception as e:
        print(f"Error downloading dataset: {e}")
        sys.exit(1)

if __name__ == "__main__":
    download_skin_dataset()
