ALTER TABLE `events` ADD `payment_pilot` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `registration_payments` ADD `booking_state` text;--> statement-breakpoint
ALTER TABLE `registration_payments` ADD `cancelled_at` integer;--> statement-breakpoint
ALTER TABLE `registration_payments` ADD `cancellation_reason` text;
--> statement-breakpoint
CREATE TRIGGER payment_pilot_party_guard BEFORE UPDATE OF role,extra_guests,status,paid_at,paid_amount_cents ON registrations
WHEN EXISTS(SELECT 1 FROM registration_payments p WHERE p.registration_id=OLD.id AND p.booking_state IS NOT NULL)
AND (NEW.role<>OLD.role OR NEW.extra_guests<>OLD.extra_guests
 OR (OLD.status='cancelled' AND NEW.status<>'cancelled')
 OR NEW.status NOT IN ('confirmed','cancelled')
 OR ((NEW.paid_at IS NOT OLD.paid_at OR NEW.paid_amount_cents IS NOT OLD.paid_amount_cents)
 AND NOT EXISTS(SELECT 1 FROM registration_payments p WHERE p.registration_id=OLD.id AND p.state='verified' AND p.received_cents=NEW.paid_amount_cents)))
BEGIN SELECT RAISE(ABORT,'payment_pilot_review_required'); END;
--> statement-breakpoint
CREATE TRIGGER payment_pilot_cancel AFTER UPDATE OF status ON registrations
WHEN NEW.status='cancelled' AND OLD.status<>'cancelled'
BEGIN
 UPDATE registration_payments SET booking_state='cancelled',cancelled_at=NEW.updated_at,cancellation_reason='cancelled',
 state=CASE WHEN received_cents>refunded_cents THEN 'refund_pending' ELSE state END,version=version+1,updated_at=NEW.updated_at
 WHERE registration_id=NEW.id AND booking_state IS NOT NULL;
END;
