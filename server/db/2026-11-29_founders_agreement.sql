-- Founders Partnership Agreement signed 2026-11-29 (Effective Date).
-- Clause 3: 30% of net profit split by shares (Suhaib, Mohammed, Hesham 85,000 = 8.5% each; Husain 45,000 = 4.5%).
-- Clause 4: Hesham gets no monthly share during his deal arrangement; his earning starts when partners.earning_start is set.
-- Clause 5.1: vesting starts on the Effective Date for all four founders.
BEGIN;
ALTER TABLE partners ADD COLUMN IF NOT EXISTS earning_start date;
ALTER TABLE partners DROP CONSTRAINT IF EXISTS partners_partner_name_check;
ALTER TABLE partners ADD CONSTRAINT partners_partner_name_check CHECK (partner_name = ANY (ARRAY['suhaib','mohammed','hisham','husain']));
ALTER TABLE partner_withdrawals DROP CONSTRAINT IF EXISTS partner_withdrawals_partner_name_check;
ALTER TABLE partner_withdrawals ADD CONSTRAINT partner_withdrawals_partner_name_check CHECK (partner_name = ANY (ARRAY['suhaib','mohammed','hisham','husain']));
ALTER TABLE partner_dividends DROP CONSTRAINT IF EXISTS partner_dividends_partner_name_check;
ALTER TABLE partner_dividends ADD CONSTRAINT partner_dividends_partner_name_check CHECK (partner_name = ANY (ARRAY['suhaib','mohammed','hisham','husain']));
UPDATE partners SET vesting_start = '2026-11-29' WHERE vesting_start IS NULL;
UPDATE partners SET earning_start = '2026-11-29' WHERE partner_name IN ('suhaib','mohammed');
INSERT INTO partners (id, partner_name, vesting_start, earning_start) VALUES ('partner_husain','husain','2026-11-29','2026-11-29')
  ON CONFLICT (partner_name) DO UPDATE SET vesting_start = EXCLUDED.vesting_start, earning_start = EXCLUDED.earning_start;
-- EUEG, 2026-11-29: client paid 780.800 by Tap, Tap kept 23.223, 757.577 received and sent in full to Hisham (+0.110 Benefit fee).
INSERT INTO payments (id, project_id, amount, date, note) VALUES ('mx1u9owvnb1905fu7','mwkug3344dckf9z8uar',780.800,'2026-11-29','Tap payment 780.800 (Tap fee 23.223 deducted, 757.577 received)');
INSERT INTO expenses (id, project_id, amount, date, description) VALUES
  ('mx1u9owxcjhcum2as','mwkug3344dckf9z8uar',23.223,'2026-11-29','Tap payment fee (Tap processing rate on the 780.800 payment)'),
  ('mx1u9ox0r0xc3pxr5','mwkug3344dckf9z8uar',757.577,'2026-11-29','Hisham payout towards 75% of this project''s net profits (full 757.577 received)'),
  ('mx1u9ox2vu7d4c0o5','mwkug3344dckf9z8uar',0.110,'2026-11-29','BenefitPay transfer fee for Hisham payout');
COMMIT;
