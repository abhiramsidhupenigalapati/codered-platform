USERS = {
    "alice": "pass123",
    "bob": "secret456",
}

PRODUCTS = {
    "item_001": {"name": "Laptop", "price": 999.99, "stock": 10},
    "item_002": {"name": "Mouse", "price": 29.99, "stock": 50},
    "item_003": {"name": "Keyboard", "price": 79.99, "stock": 25},
}

ORDERS = []


def get_user(username, password):
    if USERS.get(username) == password:
        return {"username": username}
    return None


def get_product(product_id):
    return PRODUCTS.get(product_id)


def update_stock(product_id, quantity):
    if product_id in PRODUCTS:
        PRODUCTS[product_id]["stock"] -= quantity
        return True
    return False


def save_order(order):
    ORDERS.append(order)
    return len(ORDERS)


def get_orders():
    return ORDERS
