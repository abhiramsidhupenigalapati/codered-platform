import zipfile
import os

source = r"C:\codered-platform\sample-ecommerce"
output = r"C:\codered-platform\ecommerce-project.zip"

with zipfile.ZipFile(output, "w", zipfile.ZIP_DEFLATED) as zf:
    for fname in os.listdir(source):
        if fname.endswith(".py"):
            zf.write(os.path.join(source, fname), fname)

print("Created:", output)
print("Files included:")
with zipfile.ZipFile(output, "r") as zf:
    for name in zf.namelist():
        print(" ", name)
