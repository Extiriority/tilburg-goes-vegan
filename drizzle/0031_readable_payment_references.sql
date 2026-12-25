DROP TRIGGER allocate_payment_reference;
--> statement-breakpoint
CREATE TRIGGER allocate_payment_reference AFTER INSERT ON registration_payments
BEGIN
 UPDATE payment_reference_counter SET last_number=CASE
   WHEN NEW.reference='' THEN last_number+1
   WHEN length(NEW.reference) BETWEEN 10 AND 13 AND substr(NEW.reference,1,4)='TGV-'
     AND substr(NEW.reference,5) NOT GLOB '*[^0-9]*'
     THEN MAX(last_number,CAST(substr(NEW.reference,5) AS INTEGER))
   ELSE last_number END WHERE id=1;
 UPDATE registration_payments SET reference=(SELECT 'TGV-'
   ||substr('23456789ABCDEFGHJKLMNPQRSTUVWXYZ',1+(random() & 31),1)
   ||substr('23456789ABCDEFGHJKLMNPQRSTUVWXYZ',1+(random() & 31),1)
   ||substr('23456789ABCDEFGHJKLMNPQRSTUVWXYZ',1+(random() & 31),1)
   ||substr('23456789ABCDEFGHJKLMNPQRSTUVWXYZ',1+(random() & 31),1)
   ||'-'||char(65+(((last_number-1)/26)%26))||char(65+((last_number-1)%26))
   FROM payment_reference_counter WHERE id=1)
   WHERE registration_id=NEW.registration_id AND NEW.reference='';
END;
