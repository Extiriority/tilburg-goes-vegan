CREATE TABLE `payment_reviews` (
	`id` text PRIMARY KEY NOT NULL,
	`registration_id` text NOT NULL,
	`previous_state` text NOT NULL,
	`previous_booking_state` text,
	`previous_received_cents` integer NOT NULL,
	`previous_bank_reference` text,
	`previous_paid_at` integer,
	`previous_paid_amount_cents` integer,
	`applied_version` integer NOT NULL,
	`undone_at` integer,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`registration_id`) REFERENCES `registrations`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
ALTER TABLE `registration_payments` ADD `bank_reference` text;--> statement-breakpoint
CREATE UNIQUE INDEX `registration_payments_bank_reference_unique` ON `registration_payments` (`bank_reference`);
--> statement-breakpoint
DROP TRIGGER payment_pilot_party_guard;
--> statement-breakpoint
CREATE TRIGGER payment_pilot_party_guard BEFORE UPDATE OF role,extra_guests,status,paid_at,paid_amount_cents ON registrations
WHEN EXISTS(SELECT 1 FROM registration_payments p WHERE p.registration_id=OLD.id AND p.booking_state IS NOT NULL)
AND (NEW.role<>OLD.role OR NEW.extra_guests<>OLD.extra_guests
 OR (OLD.status='cancelled' AND NEW.status<>'cancelled')
 OR NEW.status NOT IN ('confirmed','cancelled')
 OR ((NEW.paid_at IS NOT OLD.paid_at OR NEW.paid_amount_cents IS NOT OLD.paid_amount_cents)
 AND NOT EXISTS(SELECT 1 FROM registration_payments p WHERE p.registration_id=OLD.id AND ((p.received_cents>0 AND p.received_cents=NEW.paid_amount_cents AND NEW.paid_at IS NOT NULL AND p.state IN ('verified','review')) OR (p.received_cents=0 AND NEW.paid_at IS NULL AND NEW.paid_amount_cents=0)))))
BEGIN SELECT RAISE(ABORT,'payment_pilot_review_required'); END;
