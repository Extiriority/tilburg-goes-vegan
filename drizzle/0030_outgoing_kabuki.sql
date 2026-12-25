CREATE TABLE `payment_reference_counter` (
	`id` integer PRIMARY KEY NOT NULL,
	`last_number` integer DEFAULT 0 NOT NULL,
	CONSTRAINT "payment_reference_counter_values" CHECK("payment_reference_counter"."id"=1 AND typeof("payment_reference_counter"."last_number")='integer' AND "payment_reference_counter"."last_number" BETWEEN 0 AND 999999999)
);
--> statement-breakpoint
INSERT INTO payment_reference_counter(id,last_number)
SELECT 1,COALESCE(MAX(CAST(substr(reference,5) AS INTEGER)),0) FROM registration_payments
WHERE length(reference) BETWEEN 10 AND 13 AND substr(reference,1,4)='TGV-'
  AND substr(reference,5) NOT GLOB '*[^0-9]*';
--> statement-breakpoint
CREATE TRIGGER allocate_payment_reference AFTER INSERT ON registration_payments
BEGIN
 UPDATE payment_reference_counter SET last_number=CASE
   WHEN NEW.reference='' THEN last_number+1
   WHEN length(NEW.reference) BETWEEN 10 AND 13 AND substr(NEW.reference,1,4)='TGV-'
     AND substr(NEW.reference,5) NOT GLOB '*[^0-9]*'
     THEN MAX(last_number,CAST(substr(NEW.reference,5) AS INTEGER))
   ELSE last_number END WHERE id=1;
 UPDATE registration_payments SET reference=(SELECT printf('TGV-%06d',last_number) FROM payment_reference_counter WHERE id=1)
   WHERE registration_id=NEW.registration_id AND NEW.reference='';
END;
