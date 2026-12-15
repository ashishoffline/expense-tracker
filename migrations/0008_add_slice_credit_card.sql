-- Migration 0008: Add Slice UPI Credit Card (1095)

INSERT OR
IGNORE INTO accounts (id, type, bank, variant, network, card_last4, account_last4, display_name)
VALUES
    ('slice-upi-rupay-1095', 'CREDIT_CARD', 'SLICE', 'UPI', 'RuPay', '1095', NULL, 'Slice UPI - RuPay (1095)');
