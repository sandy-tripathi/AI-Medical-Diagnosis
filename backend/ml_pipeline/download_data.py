import os
import subprocess
import sys

def download_dataset():
    # Check if ~/.kaggle/kaggle.json exists
    kaggle_dir = os.path.expanduser("~/.kaggle")
    if not os.path.exists(os.path.join(kaggle_dir, "kaggle.json")):
        print("ERROR: Kaggle API credentials not found.")
        print("Please go to Kaggle.com -> Account -> Create New API Token.")
        print(f"Place the downloaded 'kaggle.json' file into this directory: {kaggle_dir}")
        sys.exit(1)

    dataset = "paultimothymooney/chest-xray-pneumonia"
    dest_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "dataset"))

    print(f"Downloading dataset '{dataset}' into '{dest_dir}'...")
    print("This is a 1.2GB dataset, please wait...")
    
    try:
        import kaggle
        # Authenticate implicitly uses ~/.kaggle/kaggle.json
        kaggle.api.authenticate()
        kaggle.api.dataset_download_cli(dataset, path=dest_dir, unzip=True)
        print("Download and unzip complete!")
    except Exception as e:
        print(f"An error occurred: {e}")

if __name__ == "__main__":
    download_dataset()
