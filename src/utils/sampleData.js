export const SAMPLE_NOISY_TEXT = `=== [1] CUSTOMER SUPPORT ESCALATION #SUP-88412 (2026-11-27T14:32:05Z) ===
Reporter: Priya Sharma <priya.sharma@finvault.in> (alt contact: PRIYA.SHARMA@finvault.in)
Secondary Escalation CC: devops-alerts@finvault.in | TimestampEpoch: 1732705667
Callback Numbers: +91 98765 43210, 09811223344, +1 (415) 555-0192, and backup 9123456789
Issue: Customer reported failed checkout on Luhn-valid Visa 4532-0151-1283-0366 and backup Mastercard 5425 2334 3010 9903.
Note: Shipment Tracking ID 9988-7766-5544-3321 (Luhn-invalid 16-digit ID) and Warehouse Batch 2345-6789-0123-4567 (Luhn-invalid 16-digit ID) must NOT be redacted!
Legacy Order Reference (Luhn-invalid 16-digit ID): 1234567890123456

=== [2] EDGE GATEWAY & AUTH SERVER LOG (2026-11-27 14:33:19 UTC) ===
[INFO] 2026-11-27T14:33:19.402Z src_ip=192.168.14.88 dst_ip=10.24.0.15 actor=priya.sharma@finvault.in status=200
[WARN] 2026-11-27T14:34:02.118Z ipv6_client=2001:0db8:85a3:0000:0000:8a2e:0370:7334 peer=fe80::1ff:fe23:4567:890a
[DEBUG] Rate limit check at 09:15:00 for internal build v2.4.18 (not an IP) and token devops-alerts@finvault.in

=== [3] HR & CLINICAL KYC VERIFICATION SNIPPET ===
Employee Name: Rohan Verma | Email: rohan.verma@healthbridge.org
Tax PAN: ABCDE1234F | Secondary Signatory PAN: BGLPS9876K
Aadhaar UID (Grouped Space): 2345 6789 0123
Aadhaar UID (Grouped Hyphen): 8765-4321-0987
Aadhaar UID (Continuous): 345678901234
Reimbursement Card (Luhn-valid Visa Test): 4111111111111111
Emergency Mobile: +91-9988776655 | Clinic Desk: +44 20 7946 0958`;

export const SAMPLE_CSV_TEXT = `ticket_id,customer_email,phone,pan,aadhaar,payment_or_tracking_id,client_ip,notes
SUP-101,priya.sharma@finvault.in,+91 98765 43210,ABCDE1234F,2345 6789 0123,4532-0151-1283-0366,192.168.14.88,"Luhn-valid Visa, repeat user"
SUP-102,rohan.verma@healthbridge.org,+1-415-555-0192,BGLPS9876K,8765-4321-0987,9988-7766-5544-3321,2001:0db8:85a3:0000:0000:8a2e:0370:7334,"Luhn-invalid 16-digit tracking ID"
SUP-103,PRIYA.SHARMA@finvault.in,09811223344,ABCDE1234F,345678901234,5425 2334 3010 9903,fe80::1ff:fe23:4567:890a,"Same email & PAN for pseudonym check"`;
