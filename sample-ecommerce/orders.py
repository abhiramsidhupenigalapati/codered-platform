from database import get_product, update_stock, save_order
from inventory import check_stock, reserve_item
from payments import process_payment
from notifications import send_confirmation


def place_order(session_id, product_id, quantity=1):
    product = get_product(product_id)
    if not product:
        print("Product not found")
        return None

    if not check_stock(product_id, quantity):
        print("Insufficient stock")
        return None

    total = calculate_total(product["price"], quantity)
    payment_ok = process_payment(session_id, total)

    if not payment_ok:
        print("Payment failed")
        return None

    reserve_item(product_id, quantity)
    update_stock(product_id, quantity)

    order = build_order(session_id, product_id, quantity, total)
    order_id = save_order(order)

    send_confirmation(session_id, order_id, product["name"])
    return order_id


def calculate_total(price, quantity):
    tax_rate = 0.08
    subtotal = price * quantity
    tax = subtotal * tax_rate
    return round(subtotal + tax, 2)


def build_order(session_id, product_id, quantity, total):
    return {
        "session_id": session_id,
        "product_id": product_id,
        "quantity": quantity,
        "total": total,
        "status": "confirmed",
    }


def cancel_order(order_id):
    from database import get_orders
    orders = get_orders()
    for order in orders:
        if order.get("id") == order_id:
            order["status"] = "cancelled"
            return True
    return False
