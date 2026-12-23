from sqlalchemy import Select, func, or_, select
from sqlalchemy.orm import Session, selectinload

from app.models import Order


class OrderRepository:
    def __init__(self, db: Session) -> None:
        self._db = db

    def code_taken(self, code: str) -> bool:
        return self._db.scalar(select(Order.id).where(Order.code == code)) is not None

    def get(self, code: str) -> Order | None:
        return self._db.scalar(
            select(Order).where(Order.code == code).options(selectinload(Order.items))
        )

    def _filtered(self, status: str | None, search: str) -> Select[tuple[Order]]:
        stmt = select(Order)
        if status:
            stmt = stmt.where(Order.status == status)
        if search:
            like = f"%{search}%"
            stmt = stmt.where(
                or_(
                    Order.code.ilike(like),
                    Order.customer_name.ilike(like),
                    Order.phone.ilike(like),
                )
            )
        return stmt

    def page(
        self, status: str | None, search: str, offset: int, limit: int
    ) -> tuple[list[Order], int]:
        stmt = self._filtered(status, search)
        total = self._db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
        items = self._db.scalars(
            stmt.options(selectinload(Order.items))
            .order_by(Order.created_at.desc(), Order.id.desc())
            .offset(offset)
            .limit(limit)
        ).all()
        return list(items), total

    def counts_by_status(self) -> dict[str, int]:
        rows = self._db.execute(select(Order.status, func.count()).group_by(Order.status)).all()
        return {status: count for status, count in rows}

    def add(self, order: Order) -> None:
        self._db.add(order)

    def save(self) -> None:
        self._db.commit()
