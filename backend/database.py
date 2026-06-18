from motor.motor_asyncio import AsyncIOMotorClient
from config import MONGODB_URI

client: AsyncIOMotorClient = None
db = None

async def connect_db():
    """Connect to MongoDB Atlas."""
    global client, db
    print(f"Connecting to MongoDB...")
    client = AsyncIOMotorClient(MONGODB_URI)
    db = client.get_default_database()
    # Verify connection
    await client.admin.command("ping")
    print("MongoDB connection successful!")

async def close_db():
    """Close the MongoDB connection."""
    global client
    if client:
        client.close()
        print("MongoDB connection closed.")

def get_db():
    """Return the database instance."""
    return db

# Collection helpers
def users_collection():
    return db["users"]

def scans_collection():
    return db["scans"]

def comments_collection():
    return db["comments"]
