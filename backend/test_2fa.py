import pyotp

secret = pyotp.random_base32()

print("NEW SECRET:", secret)
print("SECRET LENGTH:", len(secret))

totp = pyotp.TOTP(secret)

print("CURRENT OTP:", totp.now())