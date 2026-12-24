CREATE TABLE `registration_payments` (
	`registration_id` text PRIMARY KEY NOT NULL,
	`reference` text NOT NULL,
	`expected_cents` integer NOT NULL,
	`received_cents` integer DEFAULT 0 NOT NULL,
	`refunded_cents` integer DEFAULT 0 NOT NULL,
	`state` text DEFAULT 'pending' NOT NULL,
	`version` integer DEFAULT 0 NOT NULL,
	`verified_at` integer,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`registration_id`) REFERENCES `registrations`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "payment_values" CHECK(typeof("registration_payments"."expected_cents")='integer' AND "registration_payments"."expected_cents" BETWEEN 0 AND 70000
  AND typeof("registration_payments"."received_cents")='integer' AND "registration_payments"."received_cents">=0
  AND typeof("registration_payments"."refunded_cents")='integer' AND "registration_payments"."refunded_cents" BETWEEN 0 AND "registration_payments"."received_cents"
  AND "registration_payments"."state" IN ('pending','review','verified','exempt','refund_pending','refunded')
  AND "registration_payments"."version">=0 AND ("registration_payments"."state"<>'exempt' OR "registration_payments"."expected_cents"=0))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `registration_payments_reference_unique` ON `registration_payments` (`reference`);