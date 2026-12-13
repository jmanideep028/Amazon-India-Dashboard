"""Convert the sales workbook into data/orders.js.

Browsers block fetch() on file:// pages, so the dashboard loads the orders
as a plain script instead of reading the workbook.
"""
import json
from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "data" / "Amazon_Sales_Data_India.xlsx"
TARGET = ROOT / "data" / "orders.js"

STATUSES = {"Delivered", "Shipped", "Returned", "Cancelled"}

COLUMNS = {
    "Order_Date": "date",
    "Category": "category",
    "Product": "product",
    "Quantity": "units",
    "Total_Sales_INR": "sales",
    "Profit_INR": "profit",
    "Payment_Method": "payment",
    "Fulfillment": "fulfillment",
    "Order_Status": "status",
    "Ship_State": "state",
}


def validate_workbook(df):
    if df.isna().any().any():
        raise ValueError("workbook has empty cells")
    if df["Order_ID"].duplicated().any():
        raise ValueError("duplicate Order_ID values")
    unknown = set(df["Order_Status"]) - STATUSES
    if unknown:
        raise ValueError(f"unexpected order status: {unknown}")
    # Allow a little rounding drift between the stored total and price x qty x discount.
    expected = df["Unit_Price_INR"] * df["Quantity"] * (1 - df["Discount_Pct"])
    if ((expected - df["Total_Sales_INR"]).abs() > 0.01).any():
        raise ValueError("Total_Sales_INR does not match price, quantity and discount")


def main():
    df = pd.read_excel(SOURCE)
    validate_workbook(df)
    orders = df[list(COLUMNS)].rename(columns=COLUMNS)
    orders["date"] = pd.to_datetime(orders["date"]).dt.strftime("%Y-%m-%d")
    payload = json.dumps(orders.to_dict("records"), separators=(",", ":"), ensure_ascii=False)
    TARGET.write_text(f"const ORDERS = {payload};\n", encoding="utf-8")


if __name__ == "__main__":
    main()