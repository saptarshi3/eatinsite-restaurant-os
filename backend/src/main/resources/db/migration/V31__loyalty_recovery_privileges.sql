-- Only the guarded SECURITY DEFINER collector may assert debt repayment.
REVOKE INSERT ON loyalty_clawback_recovery FROM resto_runtime;
