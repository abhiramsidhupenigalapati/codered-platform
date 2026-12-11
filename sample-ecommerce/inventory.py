from database import get_product, update_stock

RESERVED = {}


def check_stock(product_id, quantity):
    product = get_product(product_id)
    if not product:
        return False
    reserved = RESERVED.get(product_id, 0)
    available = product["stock"] - reserved
    return available >= quantity


def reserve_item(product_id, quantity):
    RESERVED[product_id] = RESERVED.get(product_id, 0) + quantity
    print(f"Reserved {quantity} of {product_id}")


def release_item(product_id, quantity):
    if product_id in RESERVED:
        RESERVED[product_id] = max(0, RESERVED[product_id] - quantity)
        print(f"Released {quantity} of {product_id}")


def get_inventory_status():
    products = {}
    for pid in ["item_001", "item_002", "item_003"]:
        product = get_product(pid)
        if product:
            reserved = RESERVED.get(pid, 0)
            products[pid] = {
                "stock": product["stock"],
                "reserved": reserved,
                "available": product["stock"] - reserved,
            }
    return products
