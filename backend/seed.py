"""
Seed script: populates FreshMart with sample categories, products, and an admin user.
Run: python seed.py
"""
import asyncio
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine
from sqlalchemy.orm import sessionmaker
from app.core.config import settings
from app.core.security import get_password_hash
from app.models.user import User, UserRole
from app.models.product import Product, Category
from app.models.inventory import Inventory
from app.db.session import Base

engine = create_async_engine(settings.DATABASE_URL, echo=False)
AsyncSessionLocal = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

CATEGORIES = [
    "Vegetables", "Fruits", "Dairy & Eggs", "Bakery",
    "Meat & Fish", "Snacks", "Beverages", "Grains & Pulses"
]

PRODUCTS = [
    # Vegetables
    ("Fresh Tomatoes", "Farm-fresh red tomatoes", "Vegetables", 40, 150, "https://images.unsplash.com/photo-1561136594-7f68413baa99?w=400"),
    ("Onions (1 kg)", "Premium quality onions", "Vegetables", 35, 200, "https://images.unsplash.com/photo-1508747703725-719777637510?w=400"),
    ("Potatoes (1 kg)", "Fresh potatoes", "Vegetables", 30, 250, "https://images.unsplash.com/photo-1518977676601-b53f82aba655?w=400"),
    ("Green Capsicum", "Crunchy green bell pepper", "Vegetables", 25, 100, None),
    ("Spinach (bunch)", "Fresh palak leaves", "Vegetables", 20, 80, None),
    ("Carrots (500g)", "Fresh orange carrots", "Vegetables", 30, 120, None),
    # Fruits
    ("Bananas (dozen)", "Ripe yellow bananas", "Fruits", 50, 180, "https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?w=400"),
    ("Apples (1 kg)", "Himalayan red apples", "Fruits", 120, 90, "https://images.unsplash.com/photo-1567306226416-28f0efdc88ce?w=400"),
    ("Mangoes (1 kg)", "Alphonso mangoes", "Fruits", 200, 60, None),
    ("Watermelon", "Sweet seedless watermelon", "Fruits", 80, 40, None),
    # Dairy
    ("Full Cream Milk (1L)", "Fresh pasteurized milk", "Dairy & Eggs", 60, 300, None),
    ("Eggs (12 pcs)", "Farm-fresh eggs", "Dairy & Eggs", 90, 200, None),
    ("Paneer (200g)", "Soft homemade paneer", "Dairy & Eggs", 80, 100, None),
    ("Butter (100g)", "Amul butter", "Dairy & Eggs", 55, 150, None),
    # Bakery
    ("Whole Wheat Bread", "Healthy multigrain bread", "Bakery", 45, 80, None),
    ("Croissants (2 pcs)", "Buttery flaky croissants", "Bakery", 70, 50, None),
    # Grains
    ("Basmati Rice (1 kg)", "Long-grain premium basmati", "Grains & Pulses", 110, 200, None),
    ("Toor Dal (500g)", "Yellow pigeon peas", "Grains & Pulses", 80, 150, None),
    ("Wheat Atta (1 kg)", "Chakki fresh atta", "Grains & Pulses", 55, 200, None),
    # Beverages
    ("Orange Juice (1L)", "Fresh pressed orange juice", "Beverages", 120, 70, None),
    ("Coconut Water (500ml)", "Natural tender coconut water", "Beverages", 50, 100, None),
    # Snacks
    ("Chips (100g)", "Crispy salted chips", "Snacks", 30, 200, None),
    ("Biscuits (200g)", "Marie gold biscuits", "Snacks", 25, 180, None),
    # Meat
    ("Chicken Breast (500g)", "Boneless chicken breast", "Meat & Fish", 180, 5, None),
    ("Fish Fillet (500g)", "Fresh Rohu fillet", "Meat & Fish", 200, 0, None),
]


async def seed():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    async with AsyncSessionLocal() as db:
        # Create categories
        cat_map = {}
        for cname in CATEGORIES:
            from sqlalchemy import select
            res = await db.execute(select(Category).where(Category.category_name == cname))
            cat = res.scalar_one_or_none()
            if not cat:
                cat = Category(category_name=cname)
                db.add(cat)
                await db.flush()
            cat_map[cname] = cat.id

        # Create admin user
        from sqlalchemy import select
        res = await db.execute(select(User).where(User.email == "admin@freshmart.com"))
        if not res.scalar_one_or_none():
            admin = User(
                username="admin",
                email="admin@freshmart.com",
                hashed_password=get_password_hash("admin123"),
                role=UserRole.ADMIN
            )
            db.add(admin)

        # Create customer user
        res = await db.execute(select(User).where(User.email == "customer@freshmart.com"))
        if not res.scalar_one_or_none():
            customer = User(
                username="customer",
                email="customer@freshmart.com",
                hashed_password=get_password_hash("customer123"),
                role=UserRole.CUSTOMER
            )
            db.add(customer)

        # Create products
        for name, desc, cat, price, stock, image in PRODUCTS:
            res = await db.execute(select(Product).where(Product.name == name))
            if not res.scalar_one_or_none():
                p = Product(
                    name=name, description=desc,
                    category_id=cat_map.get(cat),
                    price=price, stock_quantity=stock, image=image
                )
                db.add(p)
                await db.flush()
                inv = Inventory(product_id=p.id, available_stock=stock)
                db.add(inv)

        await db.commit()
        print("✅ Seed completed!")
        print("   Admin: admin@freshmart.com / admin123")
        print("   Customer: customer@freshmart.com / customer123")
        print(f"   {len(PRODUCTS)} products, {len(CATEGORIES)} categories seeded.")


if __name__ == "__main__":
    asyncio.run(seed())
