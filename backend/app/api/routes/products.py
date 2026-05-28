from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from typing import List, Optional

from app.db.session import get_db
from app.models.product import Product, Category
from app.models.review import Review
from app.models.inventory import Inventory
from app.schemas.schemas import ProductCreate, ProductUpdate, ProductOut, CategoryCreate, CategoryOut
from app.core.security import get_current_user, get_current_admin
from app.models.user import User

router = APIRouter(prefix="/products", tags=["Products"])


@router.get("/categories", response_model=List[CategoryOut])
async def get_categories(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Category))
    return result.scalars().all()


@router.post("/categories", response_model=CategoryOut, status_code=201)
async def create_category(
    data: CategoryCreate,
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(get_current_admin)
):
    cat = Category(category_name=data.category_name)
    db.add(cat)
    await db.commit()
    await db.refresh(cat)
    return cat


@router.get("", response_model=List[ProductOut])
async def list_products(
    search: Optional[str] = Query(None),
    category_id: Optional[int] = Query(None),
    min_price: Optional[float] = Query(None),
    max_price: Optional[float] = Query(None),
    skip: int = 0,
    limit: int = 50,
    db: AsyncSession = Depends(get_db)
):
    query = select(Product)
    if search:
        query = query.where(Product.name.ilike(f"%{search}%"))
    if category_id:
        query = query.where(Product.category_id == category_id)
    if min_price is not None:
        query = query.where(Product.price >= min_price)
    if max_price is not None:
        query = query.where(Product.price <= max_price)
    query = query.offset(skip).limit(limit)
    result = await db.execute(query)
    products = result.scalars().all()

    out = []
    for p in products:
        avg = await db.execute(
            select(func.avg(Review.rating)).where(Review.product_id == p.id)
        )
        cat_name = None
        if p.category_id:
            cr = await db.execute(select(Category).where(Category.id == p.category_id))
            cat = cr.scalar_one_or_none()
            cat_name = cat.category_name if cat else None
        po = ProductOut.model_validate(p)
        po.average_rating = round(avg.scalar() or 0.0, 1)
        po.category_name = cat_name
        out.append(po)
    return out


@router.get("/{product_id}", response_model=ProductOut)
async def get_product(product_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Product).where(Product.id == product_id))
    p = result.scalar_one_or_none()
    if not p:
        raise HTTPException(status_code=404, detail="Product not found")
    avg = await db.execute(select(func.avg(Review.rating)).where(Review.product_id == p.id))
    cat_name = None
    if p.category_id:
        cr = await db.execute(select(Category).where(Category.id == p.category_id))
        cat = cr.scalar_one_or_none()
        cat_name = cat.category_name if cat else None
    po = ProductOut.model_validate(p)
    po.average_rating = round(avg.scalar() or 0.0, 1)
    po.category_name = cat_name
    return po


@router.post("", response_model=ProductOut, status_code=201)
async def create_product(
    data: ProductCreate,
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(get_current_admin)
):
    p = Product(**data.model_dump())
    db.add(p)
    await db.flush()
    # Create inventory entry
    inv = Inventory(product_id=p.id, available_stock=data.stock_quantity)
    db.add(inv)
    await db.commit()
    await db.refresh(p)
    po = ProductOut.model_validate(p)
    po.average_rating = 0.0
    return po


@router.put("/{product_id}", response_model=ProductOut)
async def update_product(
    product_id: int,
    data: ProductUpdate,
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(get_current_admin)
):
    result = await db.execute(select(Product).where(Product.id == product_id))
    p = result.scalar_one_or_none()
    if not p:
        raise HTTPException(status_code=404, detail="Product not found")
    for k, v in data.model_dump(exclude_none=True).items():
        setattr(p, k, v)
    if data.stock_quantity is not None:
        inv_res = await db.execute(select(Inventory).where(Inventory.product_id == product_id))
        inv = inv_res.scalar_one_or_none()
        if inv:
            inv.available_stock = data.stock_quantity
    await db.commit()
    await db.refresh(p)
    avg = await db.execute(select(func.avg(Review.rating)).where(Review.product_id == p.id))
    po = ProductOut.model_validate(p)
    po.average_rating = round(avg.scalar() or 0.0, 1)
    return po


@router.delete("/{product_id}", status_code=204)
async def delete_product(
    product_id: int,
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(get_current_admin)
):
    result = await db.execute(select(Product).where(Product.id == product_id))
    p = result.scalar_one_or_none()
    if not p:
        raise HTTPException(status_code=404, detail="Product not found")
    await db.delete(p)
    await db.commit()
