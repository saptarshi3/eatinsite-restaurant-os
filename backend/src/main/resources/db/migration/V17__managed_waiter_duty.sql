-- Preserve pre-existing waiter operation until the restaurant starts managing their duty.
ALTER TABLE app_user ADD COLUMN shift_managed BOOLEAN NOT NULL DEFAULT FALSE;
UPDATE app_user SET shift_managed=TRUE WHERE EXISTS(SELECT 1 FROM staff_shift s WHERE s.waiter_id=app_user.id);
