export interface paths {
    "/api/session/cart/items/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put: operations["cart"];
        post?: never;
        delete: operations["remove"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/reservations/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["get"];
        put: operations["update"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/tables/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        put: operations["update_1"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/tables/{id}/waiter": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        put: operations["assign"];
        post?: never;
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        delete: operations["unassign"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/tables/sections/rename": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        put: operations["renameSection"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/reservation-lifecycle-policy": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        get: operations["policy"];
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        put: operations["policy_1"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/reservation-deposit-policy": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        get: operations["read"];
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        put: operations["update_2"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/menu/translations/items/{id}/{locale}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        put: operations["item"];
        post?: never;
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        delete: operations["removeItem"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/menu/translations/categories/{id}/{locale}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        put: operations["category"];
        post?: never;
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        delete: operations["removeCategory"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/menu/locales": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        get: operations["policy_2"];
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        put: operations["configure"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/menu-items/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        put: operations["update_3"];
        post?: never;
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        delete: operations["delete"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/menu-categories/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        put: operations["category_1"];
        post?: never;
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        delete: operations["deactivate"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/loyalty/policy": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        get: operations["policy_3"];
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        put: operations["policy_4"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/crm/customers/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        get: operations["getCustomer"];
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        put: operations["updateCustomer"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/crm/customers/{id}/consents/{channel}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        put: operations["updateCustomerConsent"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/webhooks/reservation-deposit": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** @description Provider HMAC over the exact raw request body. Never authenticate a payment from browser success. */
        post: operations["webhook"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/webhooks/payment": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** @description Provider HMAC over the exact raw request body. Never authenticate a payment from browser success. */
        post: operations["webhook_1"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/tables/{id}/seat": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["seat"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/tables/{id}/orders": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["assisted"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/tables/{id}/orders/quote": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["staffQuote"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/tables/{id}/free": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["free"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/staff/register": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["register"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/staff/otp/verify": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["verify"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/staff/otp/send": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["send"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/shifts/start": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["start"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/shifts/end": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["end"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/session/service-requests": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["guest"];
        put?: never;
        post: operations["create"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/session/payments/{id}/simulate": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["simulate"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/session/payments/start": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["start_1"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/session/orders": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["history"];
        put?: never;
        post: operations["place"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/session/orders/quote": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["quote"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/session/loyalty/redemption": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** @description One redemption per OPEN bill. Uses Idempotency-Key plus {points,billVersion,expectedValuePaise}. Atomic immutable ledger and post-GST discount; no spending when invoice rounding would produce zero payable reduction. */
        post: operations["redeem"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/session/loyalty/otp/verify": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** @description Guest token AND device cookie returned by send required. Successful single-use phone verification rotates the device credential. nominateForBill=true is an explicit bill nomination; a different account cannot displace another device's nomination. */
        post: operations["verify_1"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/session/loyalty/otp/send": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** @description Guest token required. Explicit optIn=true. Establishes a separate HttpOnly device cookie, scoped to the QR session; never returns an OTP or phone. replaceIdentity=true is required for an already linked device. */
        post: operations["send_1"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/session/heartbeat": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["heartbeat"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/session/crm/consents/{channel}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["recordConsent"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/session/bill/request": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["request"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/service-requests/{id}/resolve": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["resolve"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/service-requests/{id}/ack": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["acknowledge"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/reservations": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["list"];
        put?: never;
        post: operations["create_1"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/reservations/{id}/seat": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["seatNow"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/reservations/{id}/no-show": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["markNoShow"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/reservations/{id}/confirm": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["confirm"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/reservations/{id}/confirm-zero-deposit": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["confirmStaff"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/reservations/{id}/complete": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["complete"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/reservations/{id}/cancel": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["cancelStaff"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/reservations/{id}/arrive": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["arrive"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/push/subscriptions": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["subscribe"];
        delete: operations["remove_1"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/public/t/{token}/join": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["join"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/partner/reservations": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["hold"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/partner/reservations/{reservationId}/deposit-checkout": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["start_2"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/partner/reservations/{id}/confirm-zero-deposit": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["confirmPartner"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/partner/reservations/{id}/cancel": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["cancelPartner"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/bills/{id}/write-off": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["writeOff"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/bills/{id}/shares": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["list_1"];
        put?: never;
        post: operations["create_2"];
        delete: operations["clear"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/bills/{id}/shares/{share}/payments": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["pay"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/bills/{id}/request": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["request_1"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/bills/{id}/reopen": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["reopen"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/bills/{id}/payments": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["payments"];
        put?: never;
        post: operations["payment"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/auth/set-password": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["password"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/auth/refresh": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["refresh"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/auth/logout": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** @description Trusted Origin required. Default all=false revokes the current refresh-cookie family even after access-token expiry. all=true additionally requires authenticated staff authority. */
        post: operations["logout"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/auth/login": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["login"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/auth/forgot-password": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["forgot"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/waiters/{id}/reassign": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        post: operations["reassign"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/tables": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        get: operations["map"];
        put?: never;
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        post: operations["create_3"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/tables/{id}/rotate-qr": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        post: operations["rotate"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/tables/assign-bulk": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        post: operations["assign_1"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/staff/{id}/reject": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        post: operations["reject"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/staff/{id}/approve": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        post: operations["approve"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/staff/invite": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** @description OWNER only; invite MANAGER or CASHIER through private activation delivery. */
        post: operations["invite"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/revisions/{id}/entries": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        get: operations["entries"];
        put?: never;
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        post: operations["entry"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/revisions/{id}/close": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        post: operations["close"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/reservations/{id}/deposit-refund": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        post: operations["refund"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/reservation-deposit-refunds/{id}/reconcile": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        post: operations["recover"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/payments/{id}/refund": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        post: operations["refund_1"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/partner-keys": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        get: operations["list_2"];
        put?: never;
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        post: operations["create_4"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/partner-keys/{id}/rotate": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        post: operations["rotate_1"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/menu-items": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        get: operations["items"];
        put?: never;
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        post: operations["create_5"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/menu-items/{id}/image": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        post: operations["image"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/menu-categories": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        get: operations["categories"];
        put?: never;
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        post: operations["createCategory"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/loyalty/accounts": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        post: operations["identify"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/loyalty/accounts/{id}/adjustments": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        post: operations["adjust"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/invite-code/rotate": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        post: operations["rotate_2"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/crm/sessions/{sessionId}/verification": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        post: operations["send_2"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/crm/sessions/{sessionId}/verification/complete": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        post: operations["verify_2"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/crm/customers": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        get: operations["listCustomers"];
        put?: never;
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        post: operations["upsertCustomer"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/crm/customers/{id}/loyalty/enrol": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        post: operations["enrolLoyalty"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/bills/{id}/revisions": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        get: operations["list_3"];
        put?: never;
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        post: operations["open"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/tables/{id}/party-size": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch: operations["updatePartySize"];
        trace?: never;
    };
    "/api/orders/{id}/status": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch: operations["transition"];
        trace?: never;
    };
    "/api/order-items/{id}/cancel": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch: operations["cancel"];
        trace?: never;
    };
    "/api/kitchen/items/{id}/status": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch: operations["item_1"];
        trace?: never;
    };
    "/api/kitchen/items/{id}/cancel": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch: operations["cancel_1"];
        trace?: never;
    };
    "/api/admin/tables/{id}/out-of-service": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        patch: operations["state"];
        trace?: never;
    };
    "/api/admin/staff/{id}/suspend": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        patch: operations["suspend"];
        trace?: never;
    };
    "/api/admin/service-requests/{id}/assign": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        patch: operations["assign_2"];
        trace?: never;
    };
    "/api/admin/menu-items/{id}/availability": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        patch: operations["available"];
        trace?: never;
    };
    "/api/tables/{id}/summary": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["summary"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/shifts": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["list_4"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/session": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["current"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/session/shares": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["guest_1"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/session/payments": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["list_5"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/session/menu": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["menu"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/session/menu/suggestions": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** @description Up to 12 available dishes ranked by tenant paid-order co-occurrence, then quantity in the configured rolling history window. MENU_ORDER is an explicit no-history fallback. No customer data is returned. History cache TTL is 60 seconds; menu edits invalidate by tenant menu version. */
        get: operations["suggestions"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/session/loyalty": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** @description Returns only this device's verified identity and own nomination flag. No device cookie means unlinked; a shared guest token alone never reveals another diner's account. */
        get: operations["get_1"];
        put?: never;
        post?: never;
        /** @description Revokes only this device's identity and its own bill nomination. Guest token required; other devices and nominations are untouched. Clears the HttpOnly cookie. */
        delete: operations["unlink"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/session/loyalty/redemption/preview": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** @description Requires guest token and nominated device cookie. Optional points selects a whole-unit preview; omitted points previews the maximum. Returns nominal policy discount and actual payable reduction after existing rupee rounding. Due earned lots are expired before quoting. Redeem before payment request or payer shares. */
        get: operations["preview"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/session/join-code": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["code"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/session/cart": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["cart_1"];
        put?: never;
        post?: never;
        delete: operations["clear_1"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/session/bill": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["guest_2"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/reservations/summary": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["summary_1"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/reservations/availability": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["availability"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/push/key": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["key"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/public/t/{token}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["scan"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/public/receipts/{token}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["receipt"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/public/receipts/{token}/pdf": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["pdf"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/partner/availability": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["availability_1"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/orders": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["staff"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/menu": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["read_1"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/kitchen/orders": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["queue"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/kitchen/metrics": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["metrics"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/bills": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["list_6"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/bills/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["staff_1"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/bills/payments": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["paymentsForBills"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/auth/me": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["me"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/tenant/setup": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        get: operations["setup"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/tables/{id}/qr.png": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        get: operations["qr"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/tables/waiter-workloads": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["waiterWorkloads"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/tables/waiter-workloads": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        get: operations["waiterWorkloads_1"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/tables/sections": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["sections"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/tables/sections": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        get: operations["sections_1"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/tables": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["map_1"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/staff": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        get: operations["list_7"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/staff/{id}/document": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        get: operations["document"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/staff/summary": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        get: operations["summary_2"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/staff/pending": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        get: operations["pending"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/service-requests": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["list_8"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/service-requests": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        get: operations["list_9"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/reports/{kind}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        get: operations["get_2"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/refunds": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        get: operations["list_10"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/loyalty/accounts/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        get: operations["account"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/loyalty/accounts/{id}/transactions": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        get: operations["entries_1"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/dashboard/summary": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        get: operations["summary_3"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/crm/segments": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        get: operations["segments"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/crm/overview": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        get: operations["overview"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/crm/customers/{id}/transactions": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        get: operations["transactions"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/crm/customers/{id}/transaction-summary": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        get: operations["summary_4"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/crm/customers/{id}/timeline": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        get: operations["getTimeline"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/crm/customers/{id}/orders": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        get: operations["orders"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/crm/customers/{id}/consents": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        get: operations["getCustomerConsents"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/crm/customers/{id}/attribution-history": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        get: operations["history_1"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/crm/consents": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        get: operations["listConsents"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/crm/attribution-sessions": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        get: operations["sessions"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/admin/partner-keys/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        delete: operations["revoke"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
}
export type webhooks = Record<string, never>;
export interface components {
    schemas: {
        OrderCart: {
            /** Format: int32 */
            qty?: number;
            notes?: string;
            /** Format: int64 */
            expectedUnitPricePaise?: number;
        };
        ReservationUpdateRequest: {
            guestName?: string;
            guestPhone?: string;
            guestEmail?: string;
            /** Format: int32 */
            partySize?: number;
            /** Format: date-time */
            startAt?: string;
            /** Format: int32 */
            durationMinutes?: number;
            /** Format: uuid */
            tableId?: string;
            notes?: string;
        };
        ReservationView: {
            /** Format: uuid */
            id?: string;
            /** Format: uuid */
            tableId?: string;
            /** Format: int32 */
            tableNumber?: number;
            /** Format: int32 */
            tableCapacity?: number;
            tableSection?: string;
            guestName?: string;
            guestPhone?: string;
            guestEmail?: string;
            /** Format: int32 */
            partySize?: number;
            /** Format: date-time */
            startAt?: string;
            /** Format: date-time */
            endAt?: string;
            /** Format: int32 */
            durationMinutes?: number;
            status?: string;
            source?: string;
            notes?: string;
            /** Format: int64 */
            depositPaise?: number;
            /** Format: date-time */
            holdExpiresAt?: string;
            /** Format: date-time */
            cancelledAt?: string;
            cancellationReason?: string;
            /** Format: uuid */
            sessionId?: string;
            /** Format: date-time */
            createdAt?: string;
            /** Format: date-time */
            updatedAt?: string;
        };
        TableRequest: {
            /** Format: int32 */
            number?: number;
            /** Format: int32 */
            capacity?: number;
            section?: string;
        };
        TableWaiter: {
            /** Format: uuid */
            waiterId: string;
        };
        TableSectionRename: {
            fromSection: string;
            toSection: string;
        };
        ReservationLifecyclePolicy: {
            /** Format: int32 */
            cancellationCutoffMinutes: number;
            /** Format: int32 */
            arrivalEarlyMinutes: number;
            /** Format: int32 */
            noShowGraceMinutes?: number;
            /** @enum {string} */
            noShowRefund: "REVIEW" | "FULL";
            /** @enum {string} */
            excessPolicy: "REVIEW" | "REFUND";
        };
        ReservationDepositPolicyUpdate: {
            /** Format: int64 */
            depositPaise: number;
        };
        ReservationDepositPolicy: {
            /** Format: int64 */
            depositPaise?: number;
        };
        MenuItemTranslation: {
            name?: string;
            description?: string;
            allergens?: string;
        };
        MenuCategoryTranslation: {
            name?: string;
        };
        MenuLocalePolicy: {
            defaultLocale?: string;
            enabledLocales?: string[];
        };
        MenuItemRequest: {
            /** Format: uuid */
            categoryId: string;
            name: string;
            description?: string;
            /** Format: int64 */
            pricePaise: number;
            /** Format: int32 */
            taxRateBp: number;
            /** @enum {string} */
            vegType: "VEG" | "NON_VEG" | "EGG";
            /** Format: int32 */
            spiceLevel?: number;
            /** @enum {string} */
            mainNutrient: "PROTEIN" | "CARBS" | "BOTH" | "NONE";
            allergens?: string;
            /** Format: int32 */
            prepMinutes?: number;
            /** Format: int32 */
            sortOrder?: number;
        };
        MenuCategoryRequest: {
            name: string;
            /** Format: int32 */
            sortOrder?: number;
            active: boolean;
        };
        LoyaltyPolicy: {
            enabled: boolean;
            /** Format: int64 */
            earnSpendPaise?: number;
            /** Format: int64 */
            earnPoints?: number;
            /** Format: int64 */
            redeemPoints?: number;
            /** Format: int64 */
            redeemValuePaise?: number;
            /** @enum {string} */
            expiryMode: "UNCONFIGURED" | "NEVER" | "DAYS";
            /** Format: int32 */
            expiryDays?: number;
        };
        UpdateCustomerRequest: {
            fullName?: string;
            /** Format: email */
            email?: string;
            /** Format: date */
            dateOfBirth?: string;
            /** Format: date */
            anniversaryDate?: string;
            tags?: string[];
            notes?: string;
            /** Format: int64 */
            version?: number;
        };
        ConsentItem: {
            /** @enum {string} */
            channel?: "SMS" | "EMAIL" | "WHATSAPP" | "PUSH";
            /** @enum {string} */
            status?: "OPTED_IN" | "OPTED_OUT" | "UNSET";
            source?: string;
            purpose?: string;
            evidenceRef?: string;
            evidenceDescription?: string;
            initiationMode?: string;
            /** Format: uuid */
            capturedBy?: string;
            /** Format: date-time */
            capturedAt?: string;
            /** Format: date-time */
            consentedAt?: string;
            /** Format: date-time */
            revokedAt?: string;
            /** Format: date-time */
            updatedAt?: string;
        };
        CustomerDetail: {
            /** Format: uuid */
            id?: string;
            normalizedPhone?: string;
            phoneVerified?: boolean;
            /** Format: date-time */
            phoneVerifiedAt?: string;
            phoneVerificationMethod?: string;
            /** Format: uuid */
            loyaltyAccountId?: string;
            loyaltyEnrolled?: boolean;
            fullName?: string;
            email?: string;
            /** Format: date */
            dateOfBirth?: string;
            /** Format: date */
            anniversaryDate?: string;
            tags?: string[];
            notes?: string;
            /** Format: int64 */
            version?: number;
            /** Format: date-time */
            createdAt?: string;
            /** Format: int64 */
            visits?: number;
            /** Format: date-time */
            firstVisitAt?: string;
            /** Format: date-time */
            lastVisitAt?: string;
            /** Format: int64 */
            totalSpendPaise?: number;
            /** Format: int64 */
            averageOrderValuePaise?: number;
            /** Format: int64 */
            pointsBalance?: number;
            isRepeat?: boolean;
            segments?: string[];
            consents?: {
                [key: string]: string;
            };
            /** Format: int64 */
            loyaltyPointsEarned?: number;
            /** Format: int64 */
            loyaltyPointsRedeemed?: number;
            consentDetails?: components["schemas"]["ConsentItem"][];
        };
        UpdateConsentRequest: {
            /** @enum {string} */
            status: "OPTED_IN" | "OPTED_OUT" | "UNSET";
            source?: string;
            purpose?: string;
            evidenceRef?: string;
            evidenceDescription?: string;
            /** Format: date-time */
            capturedAt?: string;
        };
        SessionSeat: {
            /** Format: int32 */
            partySize?: number;
            holdOnly?: boolean;
        };
        SessionState: {
            /** Format: uuid */
            id?: string;
            /** Format: uuid */
            tableId?: string;
            /** Format: uuid */
            restaurantId?: string;
            restaurantName?: string;
            /** Format: int32 */
            tableNumber?: number;
            status?: string;
            /** Format: int32 */
            partySize?: number;
            /** Format: date-time */
            startedAt?: string;
            /** Format: date-time */
            occupiedAt?: string;
            canOrder?: boolean;
            paymentEnabled?: boolean;
        };
        OrderLine: {
            /** Format: uuid */
            menuItemId: string;
            /** Format: int32 */
            qty?: number;
            notes?: string;
            /** Format: int64 */
            expectedUnitPricePaise?: number;
            /** Format: int32 */
            expectedTaxRateBp?: number;
            expectedPricesIncludeTax?: boolean;
        };
        OrderRequest: {
            items: components["schemas"]["OrderLine"][];
        };
        Order: {
            /** Format: uuid */
            id?: string;
            /** Format: uuid */
            sessionId?: string;
            /** Format: uuid */
            tableId?: string;
            /** Format: int32 */
            tableNumber?: number;
            /** Format: int32 */
            batchNo?: number;
            status?: string;
            placedBy?: string;
            /** Format: date-time */
            placedAt?: string;
            /** Format: date-time */
            estimatedReadyAt?: string;
            items?: components["schemas"]["OrderItem"][];
        };
        OrderItem: {
            /** Format: uuid */
            id?: string;
            /** Format: uuid */
            menuItemId?: string;
            name?: string;
            /** Format: int64 */
            unitPricePaise?: number;
            /** Format: int32 */
            taxRateBp?: number;
            /** Format: int32 */
            qty?: number;
            status?: string;
            notes?: string;
        };
        OrderPriced: {
            /** Format: uuid */
            menuItemId?: string;
            name?: string;
            /** Format: int64 */
            unitPricePaise?: number;
            /** Format: int32 */
            taxRateBp?: number;
            /** Format: int32 */
            qty?: number;
            /** Format: int64 */
            netPaise?: number;
            /** Format: int64 */
            taxPaise?: number;
            /** Format: int32 */
            prepMinutes?: number;
            pricesIncludeTax?: boolean;
            notes?: string;
        };
        OrderQuote: {
            lines?: components["schemas"]["OrderPriced"][];
            /** Format: int64 */
            subtotalPaise?: number;
            /** Format: int64 */
            taxPaise?: number;
            /** Format: int64 */
            totalPaise?: number;
            /** Format: int32 */
            estimateMinutes?: number;
            warnings?: string[];
        };
        SessionFree: {
            writeOffReason?: string;
        };
        StaffForm: {
            fullName: string;
            /** Format: email */
            email: string;
            phone: string;
            password: string;
            confirmPassword: string;
            inviteCode: string;
            /** Format: binary */
            document: Blob;
        };
        StaffVerify: {
            phone: string;
            inviteCode: string;
            otp: string;
        };
        StaffSend: {
            phone: string;
            inviteCode: string;
            captcha: string;
        };
        Waiter: {
            /** Format: uuid */
            waiterId: string;
        };
        ServiceCreate: {
            /** @enum {string} */
            type: "CALL_WAITER" | "BILL";
            message?: string;
        };
        ServiceView: {
            /** Format: uuid */
            id?: string;
            /** Format: uuid */
            sessionId?: string;
            /** Format: uuid */
            tableId?: string;
            /** Format: int32 */
            tableNumber?: number;
            type?: string;
            message?: string;
            status?: string;
            /** Format: uuid */
            assignedTo?: string;
            /** Format: date-time */
            createdAt?: string;
            /** Format: date-time */
            acknowledgedAt?: string;
            /** Format: date-time */
            resolvedAt?: string;
        };
        Simulation: {
            captured?: boolean;
        };
        Start: {
            /** Format: int64 */
            amountPaise?: number;
            /** Format: uuid */
            shareId?: string;
        };
        Checkout: {
            /** Format: uuid */
            paymentId?: string;
            gatewayOrderId?: string;
            provider?: string;
            publicKey?: string;
            /** Format: int64 */
            amountPaise?: number;
            currency?: string;
        };
        LoyaltyRedemptionRequest: {
            /** Format: int64 */
            points: number;
            /** Format: int64 */
            billVersion: number;
            /** Format: int64 */
            expectedValuePaise: number;
        };
        LoyaltyRedemptionResult: {
            /** Format: uuid */
            billId?: string;
            /** Format: uuid */
            transactionId?: string;
            /** Format: int64 */
            points?: number;
            /** Format: int64 */
            valuePaise?: number;
        };
        LoyaltyOtpVerify: {
            /** Format: uuid */
            challengeId: string;
            phone: string;
            code: string;
            nominateForBill?: boolean;
        };
        LoyaltySessionIdentity: {
            linked?: boolean;
            /** Format: uuid */
            accountId?: string;
            /** Format: int64 */
            pointsBalance?: number;
            nominatedForBill?: boolean;
        };
        LoyaltyOtpSend: {
            phone: string;
            optIn: boolean;
            replaceIdentity?: boolean;
        };
        LoyaltyOtpSent: {
            /** Format: uuid */
            challengeId?: string;
            /** Format: int32 */
            expiresInSeconds?: number;
        };
        GuestConsentRequest: {
            /** @enum {string} */
            status: "OPTED_IN" | "OPTED_OUT" | "UNSET";
            purpose?: string;
        };
        BillCharge: {
            /** Format: uuid */
            id?: string;
            name?: string;
            /** Format: int64 */
            unitPricePaise?: number;
            /** Format: int32 */
            qty?: number;
            /** Format: int32 */
            taxRateBp?: number;
            pricesIncludeTax?: boolean;
        };
        BillTaxGroup: {
            /** Format: int32 */
            rateBp?: number;
            /** Format: int64 */
            taxPaise?: number;
            /** Format: int64 */
            cgstPaise?: number;
            /** Format: int64 */
            sgstPaise?: number;
        };
        BillTotals: {
            /** Format: int64 */
            subtotalPaise?: number;
            /** Format: int64 */
            taxPaise?: number;
            /** Format: int64 */
            serviceChargePaise?: number;
            /** Format: int64 */
            discountPaise?: number;
            /** Format: int64 */
            advanceAdjustmentPaise?: number;
            /** Format: int64 */
            roundOffPaise?: number;
            /** Format: int64 */
            totalPaise?: number;
            taxes?: components["schemas"]["BillTaxGroup"][];
        };
        BillingBill: {
            /** Format: uuid */
            id?: string;
            /** Format: uuid */
            sessionId?: string;
            /** Format: uuid */
            tableId?: string;
            /** Format: int32 */
            tableNumber?: number;
            status?: string;
            invoiceNo?: string;
            /** Format: date-time */
            createdAt?: string;
            /** Format: date-time */
            paidAt?: string;
            /** Format: int64 */
            paidPaise?: number;
            /** Format: int64 */
            duePaise?: number;
            totals?: components["schemas"]["BillTotals"];
            lines?: components["schemas"]["BillCharge"][];
            receiptUrl?: string;
            discountReason?: string;
        };
        ReservationCreateRequest: {
            guestName?: string;
            guestPhone?: string;
            guestEmail?: string;
            /** Format: int32 */
            partySize?: number;
            /** Format: date-time */
            startAt?: string;
            /** Format: int32 */
            durationMinutes?: number;
            /** Format: uuid */
            tableId?: string;
            section?: string;
            source?: string;
            notes?: string;
            confirmImmediately?: boolean;
        };
        Cancellation: {
            reason: string;
        };
        Subscription: {
            endpoint: string;
            p256dh: string;
            auth: string;
        };
        SessionJoin: {
            code: string;
        };
        SessionScan: {
            outcome?: string;
            guestToken?: string;
            session?: components["schemas"]["SessionState"];
        };
        CreateHold: {
            guestName: string;
            guestPhone: string;
            /** Format: int32 */
            partySize?: number;
            /** Format: date-time */
            startAt?: string;
            /** Format: int32 */
            durationMinutes?: number;
            /** Format: uuid */
            tableId?: string;
        };
        Hold: {
            /** Format: uuid */
            id?: string;
            /** Format: uuid */
            tableId?: string;
            /** Format: int32 */
            tableNumber?: number;
            /** Format: date-time */
            startAt?: string;
            /** Format: date-time */
            endAt?: string;
            status?: string;
            /** Format: date-time */
            holdExpiresAt?: string;
            /** Format: int64 */
            depositPaise?: number;
        };
        DepositCheckout: {
            /** Format: uuid */
            paymentId?: string;
            gatewayOrderId?: string;
            provider?: string;
            publicKey?: string;
            /** Format: int64 */
            amountPaise?: number;
            currency?: string;
        };
        BillingReason: {
            reason: string;
        };
        Allocation: {
            mode: string;
            payers: components["schemas"]["Payer"][];
        };
        Payer: {
            label?: string;
            /** Format: int64 */
            amountPaise?: number;
            itemIds?: string[];
        };
        Share: {
            /** Format: uuid */
            id?: string;
            payerLabel?: string;
            /** Format: int64 */
            amountPaise?: number;
            /** Format: int64 */
            taxPaise?: number;
            /** Format: int64 */
            paidPaise?: number;
            /** Format: int64 */
            reservedPaise?: number;
            itemIds?: string[];
        };
        BillingManual: {
            /** @enum {string} */
            method: "CASH" | "CARD" | "UPI_QR";
            /** Format: int64 */
            amountPaise: number;
            reference?: string;
        };
        BillingPaid: {
            payment?: components["schemas"]["BillingPayment"];
            bill?: components["schemas"]["BillingBill"];
        };
        BillingPayment: {
            /** Format: uuid */
            id?: string;
            /** Format: uuid */
            billId?: string;
            method?: string;
            /** Format: int64 */
            amountPaise?: number;
            status?: string;
            reference?: string;
            /** Format: uuid */
            recordedBy?: string;
            /** Format: date-time */
            createdAt?: string;
            /** Format: date-time */
            paidAt?: string;
            /** Format: int64 */
            refundedPaise?: number;
            capturedUnallocated?: boolean;
        };
        BillingAdjust: {
            /** Format: int64 */
            discountPaise?: number;
            reason?: string;
        };
        AuthPassword: {
            token: string;
            newPassword: string;
        };
        AuthAccess: {
            accessToken?: string;
            role?: string;
            name?: string;
            /** Format: uuid */
            restaurantId?: string;
        };
        AuthCredentials: {
            identifier: string;
            password: string;
            otp?: string;
        };
        AuthForgot: {
            identifier: string;
        };
        Bulk: {
            tableIds: string[];
            /** Format: uuid */
            waiterId: string;
        };
        StaffReason: {
            reason: string;
        };
        Invite: {
            fullName: string;
            /** Format: email */
            email: string;
            phone: string;
            /** @enum {string} */
            role: "OWNER" | "MANAGER" | "CASHIER" | "WAITER" | "KITCHEN";
        };
        Proposal: {
            /** Format: int64 */
            proposedDeltaPaise?: number;
            reason: string;
        };
        Close: {
            accountingReviewRequired?: boolean;
        };
        DepositRefund: {
            /** Format: int64 */
            amountPaise: number;
        };
        Request: {
            /** Format: int64 */
            amountPaise?: number;
            reason: string;
        };
        CreateKey: {
            label: string;
            scopes: string[];
        };
        Issued: {
            /** Format: uuid */
            id?: string;
            prefix?: string;
            secret?: string;
        };
        Identify: {
            phone: string;
        };
        Account: {
            /** Format: uuid */
            id?: string;
            /** Format: int64 */
            pointsBalance?: number;
            /** Format: date-time */
            createdAt?: string;
        };
        Adjustment: {
            /** Format: int64 */
            pointsDelta: number;
            reason: string;
            /** Format: uuid */
            orderId?: string;
            /** Format: uuid */
            billId?: string;
        };
        Entry: {
            /** Format: uuid */
            id?: string;
            /** Format: uuid */
            accountId?: string;
            transactionType?: string;
            /** Format: int64 */
            pointsDelta?: number;
            reason?: string;
            /** Format: uuid */
            orderId?: string;
            /** Format: uuid */
            billId?: string;
            /** Format: date-time */
            createdAt?: string;
        };
        CrmVerificationSend: {
            /** Format: uuid */
            customerId: string;
            optIn: boolean;
        };
        CrmVerificationSent: {
            /** Format: uuid */
            challengeId?: string;
            /** Format: int32 */
            expiresInSeconds?: number;
        };
        CrmVerificationComplete: {
            /** Format: uuid */
            customerId: string;
            /** Format: uuid */
            challengeId: string;
            code: string;
            /** Format: int64 */
            expectedVersion?: number;
            reason?: string;
        };
        UpsertCustomerRequest: {
            phone: string;
            fullName?: string;
            /** Format: email */
            email?: string;
            /** Format: date */
            dateOfBirth?: string;
            /** Format: date */
            anniversaryDate?: string;
            tags?: string[];
            notes?: string;
        };
        CustomerSummary: {
            /** Format: uuid */
            id?: string;
            normalizedPhone?: string;
            phoneVerified?: boolean;
            /** Format: date-time */
            phoneVerifiedAt?: string;
            phoneVerificationMethod?: string;
            /** Format: uuid */
            loyaltyAccountId?: string;
            loyaltyEnrolled?: boolean;
            fullName?: string;
            email?: string;
            /** Format: date */
            dateOfBirth?: string;
            /** Format: date */
            anniversaryDate?: string;
            tags?: string[];
            notes?: string;
            /** Format: int64 */
            version?: number;
            /** Format: date-time */
            createdAt?: string;
            /** Format: int64 */
            visits?: number;
            /** Format: date-time */
            firstVisitAt?: string;
            /** Format: date-time */
            lastVisitAt?: string;
            /** Format: int64 */
            totalSpendPaise?: number;
            /** Format: int64 */
            averageOrderValuePaise?: number;
            /** Format: int64 */
            pointsBalance?: number;
            isRepeat?: boolean;
            segments?: string[];
            consents?: {
                [key: string]: string;
            };
        };
        SessionPartySize: {
            /** Format: int32 */
            partySize?: number;
        };
        OrderTransition: {
            /** @enum {string} */
            status: "PLACED" | "ACCEPTED" | "PREPARING" | "READY" | "SERVED" | "CANCELLED";
            reason?: string;
        };
        OrderCancel: {
            reason: string;
        };
        TableState: {
            outOfService: boolean;
        };
        ServiceAssign: {
            /** Format: uuid */
            waiterId: string;
        };
        MenuAvailability: {
            available: boolean;
        };
        TableSummary: {
            /** Format: uuid */
            tableId?: string;
            session?: components["schemas"]["SessionState"];
            joinCode?: string;
            orders?: components["schemas"]["Order"][];
            bill?: components["schemas"]["BillingBill"];
        };
        MenuCategory: {
            /** Format: uuid */
            id?: string;
            name?: string;
            /** Format: int32 */
            sortOrder?: number;
            active?: boolean;
            items?: components["schemas"]["MenuItem"][];
        };
        MenuItem: {
            /** Format: uuid */
            id?: string;
            /** Format: uuid */
            categoryId?: string;
            name?: string;
            description?: string;
            /** Format: int64 */
            pricePaise?: number;
            /** Format: int32 */
            taxRateBp?: number;
            vegType?: string;
            /** Format: int32 */
            spiceLevel?: number;
            mainNutrient?: string;
            allergens?: string;
            /** Format: int32 */
            prepMinutes?: number;
            imageUrl?: string;
            available?: boolean;
            /** Format: int32 */
            sortOrder?: number;
        };
        MenuSuggestion: {
            item?: components["schemas"]["MenuItem"];
            reason?: string;
            /** Format: int64 */
            paidQuantity?: number;
            /** Format: int64 */
            coOrderedBatches?: number;
        };
        LoyaltyRedemptionPreview: {
            /** Format: uuid */
            billId?: string;
            /** Format: int64 */
            billVersion?: number;
            /** Format: int64 */
            availablePoints?: number;
            /** Format: int64 */
            minimumPoints?: number;
            /** Format: int64 */
            maximumPoints?: number;
            /** Format: int64 */
            maximumValuePaise?: number;
            /** Format: int64 */
            unitPoints?: number;
            /** Format: int64 */
            unitValuePaise?: number;
            /** Format: int64 */
            previewPoints?: number;
            /** Format: int64 */
            previewValuePaise?: number;
            /** Format: int64 */
            currentPayablePaise?: number;
            /** Format: int64 */
            payableAfterPaise?: number;
            /** Format: int64 */
            payableReductionPaise?: number;
        };
        ReservationSummary: {
            /** Format: date */
            date?: string;
            timezone?: string;
            /** Format: int32 */
            total?: number;
            /** Format: int32 */
            upcoming?: number;
            /** Format: int32 */
            expectedSoon?: number;
            /** Format: int32 */
            arrived?: number;
            /** Format: int32 */
            completed?: number;
            /** Format: int32 */
            cancelled?: number;
            /** Format: int32 */
            noShow?: number;
            /** Format: int32 */
            held?: number;
            /** Format: int32 */
            totalSeatedCapacity?: number;
            /** Format: int32 */
            reservedSeatsForDay?: number;
        };
        ReservationAvailableTable: {
            /** Format: uuid */
            tableId?: string;
            /** Format: int32 */
            tableNumber?: number;
            /** Format: int32 */
            capacity?: number;
            section?: string;
        };
        BillingReceipt: {
            invoiceNo?: string;
            restaurantName?: string;
            gstin?: string;
            address?: string;
            /** Format: date-time */
            paidAt?: string;
            totals?: components["schemas"]["BillTotals"];
            lines?: components["schemas"]["BillingReceiptLine"][];
        };
        BillingReceiptLine: {
            name?: string;
            /** Format: int64 */
            unitPricePaise?: number;
            /** Format: int32 */
            qty?: number;
            /** Format: int32 */
            taxRateBp?: number;
            /** Format: int64 */
            netPaise?: number;
            /** Format: int64 */
            taxPaise?: number;
        };
        Available: {
            /** Format: uuid */
            tableId?: string;
            /** Format: int32 */
            tableNumber?: number;
            /** Format: int32 */
            capacity?: number;
        };
        KitchenItem: {
            /** Format: uuid */
            id?: string;
            /** Format: uuid */
            menuItemId?: string;
            name?: string;
            /** Format: int32 */
            qty?: number;
            status?: string;
            notes?: string;
            /** Format: date-time */
            acceptedAt?: string;
            /** Format: date-time */
            preparingAt?: string;
            /** Format: date-time */
            readyAt?: string;
            /** Format: date-time */
            servedAt?: string;
        };
        KitchenOrder: {
            /** Format: uuid */
            id?: string;
            /** Format: uuid */
            tableId?: string;
            /** Format: int32 */
            tableNumber?: number;
            /** Format: int32 */
            batchNo?: number;
            status?: string;
            placedBy?: string;
            /** Format: date-time */
            placedAt?: string;
            /** Format: date-time */
            estimatedReadyAt?: string;
            /** Format: int32 */
            totalItems?: number;
            /** Format: int32 */
            readyItems?: number;
            /** Format: int32 */
            pendingItems?: number;
            items?: components["schemas"]["KitchenItem"][];
        };
        KitchenMetrics: {
            /** Format: int32 */
            queuedOrders?: number;
            /** Format: int32 */
            acceptedOrders?: number;
            /** Format: int32 */
            preparingOrders?: number;
            /** Format: int32 */
            readyOrders?: number;
            /** Format: int32 */
            totalActiveOrders?: number;
            /** Format: int32 */
            completedToday?: number;
            /** Format: int64 */
            averagePrepSeconds?: number;
            /** Format: int64 */
            longestWaitSeconds?: number;
        };
        AuthMe: {
            /** Format: uuid */
            userId?: string;
            /** Format: uuid */
            restaurantId?: string;
            role?: string;
            name?: string;
            email?: string;
            phone?: string;
            status?: string;
            restaurantName?: string;
            restaurantAddress?: string;
            restaurantGstin?: string;
            restaurantTimezone?: string;
        };
        TenantSetup: {
            ownerState?: string;
            invitationDelivery?: string;
            menuConfigured?: boolean;
            tablesConfigured?: boolean;
            ownerMfaReady?: boolean;
            initialSetupComplete?: boolean;
        };
        WaiterWorkload: {
            /** Format: uuid */
            waiterId?: string;
            waiterName?: string;
            status?: string;
            shiftActive?: boolean;
            /** Format: int32 */
            assignedTableCount?: number;
            /** Format: int32 */
            activeSessionCount?: number;
            tableNumbers?: number[];
        };
        TableSectionSummary: {
            section?: string;
            /** Format: int32 */
            tableCount?: number;
            /** Format: int32 */
            totalCapacity?: number;
            /** Format: int32 */
            occupiedCount?: number;
            /** Format: int32 */
            availableCount?: number;
            /** Format: int64 */
            outstandingPaise?: number;
        };
        TableView: {
            /** Format: uuid */
            id?: string;
            /** Format: int32 */
            number?: number;
            /** Format: int32 */
            capacity?: number;
            section?: string;
            outOfService?: boolean;
            status?: string;
            /** Format: uuid */
            sessionId?: string;
            sessionStatus?: string;
            /** Format: int32 */
            partySize?: number;
            /** Format: int32 */
            remainingSeats?: number;
            /** Format: date-time */
            startedAt?: string;
            /** Format: date-time */
            occupiedAt?: string;
            /** Format: uuid */
            waiterId?: string;
            waiterName?: string;
            /** Format: int64 */
            orderedItemCount?: number;
            openServiceRequest?: boolean;
            billStatus?: string;
            /** Format: uuid */
            nextReservationId?: string;
            /** Format: date-time */
            nextReservationAt?: string;
            /** Format: int32 */
            nextReservationPartySize?: number;
            nextReservationStatus?: string;
            nextReservationGuestName?: string;
            /** Format: date-time */
            serverTime?: string;
        };
        StaffView: {
            /** Format: uuid */
            id?: string;
            fullName?: string;
            email?: string;
            phone?: string;
            role?: string;
            status?: string;
            /** Format: date-time */
            createdAt?: string;
            registrationStatus?: string;
            rejectReason?: string;
        };
        Activity: {
            id?: string;
            kind?: string;
            title?: string;
            detail?: string;
            /** Format: date-time */
            at?: string;
        };
        Category: {
            categoryId?: string;
            name?: string;
            /** Format: int64 */
            qty?: number;
            /** Format: int64 */
            collectedPaise?: number;
        };
        DashboardSummary: {
            /** Format: date */
            from?: string;
            /** Format: date */
            to?: string;
            timezone?: string;
            /** Format: int64 */
            grossCapturedPaise?: number;
            /** Format: int64 */
            refundedPaise?: number;
            /** Format: int64 */
            collectedPaise?: number;
            /** Format: int64 */
            paidInvoiceGrossPaise?: number;
            /** Format: int64 */
            orderCount?: number;
            /** Format: int64 */
            activeKitchenOrders?: number;
            /** Format: int64 */
            activeTables?: number;
            /** Format: int64 */
            totalTables?: number;
            /** Format: int64 */
            freeTables?: number;
            /** Format: int64 */
            runningOutstandingPaise?: number;
            /** Format: int64 */
            pendingBills?: number;
            /** Format: int64 */
            openRequests?: number;
            /** Format: int64 */
            averagePaidInvoicePaise?: number;
            daily?: components["schemas"]["Day"][];
            methods?: components["schemas"]["Method"][];
            categories?: components["schemas"]["Category"][];
            sections?: components["schemas"]["Section"][];
            runningTables?: components["schemas"]["RunningTable"][];
            activity?: components["schemas"]["Activity"][];
        };
        Day: {
            /** Format: date */
            day?: string;
            /** Format: int64 */
            collectedPaise?: number;
        };
        Method: {
            method?: string;
            /** Format: int64 */
            count?: number;
            /** Format: int64 */
            grossCapturedPaise?: number;
            /** Format: int64 */
            refundedPaise?: number;
            /** Format: int64 */
            collectedPaise?: number;
        };
        RunningTable: {
            /** Format: uuid */
            id?: string;
            /** Format: int32 */
            number?: number;
            /** Format: int32 */
            capacity?: number;
            section?: string;
            status?: string;
            /** Format: date-time */
            startedAt?: string;
            /** Format: int64 */
            outstandingPaise?: number;
        };
        Section: {
            section?: string;
            /** Format: int64 */
            total?: number;
            /** Format: int64 */
            active?: number;
            /** Format: int64 */
            runningOutstandingPaise?: number;
        };
        SegmentList: {
            /** Format: int32 */
            inactiveDays?: number;
            /** Format: int64 */
            vipSpendPaise?: number;
            /** Format: int32 */
            frequentVisits?: number;
            segments?: components["schemas"]["SegmentSummary"][];
        };
        SegmentSummary: {
            key?: string;
            label?: string;
            description?: string;
            /** Format: int64 */
            customerCount?: number;
            /** Format: int64 */
            totalSpendPaise?: number;
        };
        AttributedRevenuePoint: {
            /** Format: date */
            day?: string;
            /** Format: int64 */
            attributedRevenuePaise?: number;
            /** Format: int64 */
            totalRevenuePaise?: number;
            /** Format: int64 */
            bills?: number;
        };
        BucketCount: {
            bucket?: string;
            /** Format: int64 */
            count?: number;
        };
        CrmOverview: {
            /** Format: date */
            from?: string;
            /** Format: date */
            to?: string;
            timezone?: string;
            /** Format: int32 */
            inactiveDays?: number;
            /** Format: int64 */
            totalIdentifiableCustomers?: number;
            /** Format: int64 */
            newCustomers?: number;
            /** Format: int64 */
            newCustomersFromVisits?: number;
            /** Format: int64 */
            returningCustomers?: number;
            /** Format: int32 */
            repeatCustomerRateBp?: number;
            /** Format: int64 */
            totalRestaurantRevenuePaise?: number;
            /** Format: int64 */
            attributedCustomerRevenuePaise?: number;
            /** Format: int64 */
            anonymousRevenuePaise?: number;
            /** Format: int64 */
            attributedBillCount?: number;
            /** Format: int64 */
            averageOrderValuePaise?: number;
            averageVisitsPerCustomer?: string;
            /** Format: int64 */
            customersWithPositivePointsBalance?: number;
            /** Format: int64 */
            loyaltyPointsIssued?: number;
            /** Format: int64 */
            loyaltyPointsRedeemed?: number;
            /** Format: int64 */
            inactiveCustomers?: number;
            /** Format: int32 */
            retentionRateBp?: number;
            retentionNote?: string;
            newCustomersOverTime?: components["schemas"]["DayCount"][];
            newVsReturningOverTime?: components["schemas"]["NewVsReturningPoint"][];
            attributedRevenueOverTime?: components["schemas"]["AttributedRevenuePoint"][];
            topCustomers?: components["schemas"]["TopCustomer"][];
            visitFrequencyDistribution?: components["schemas"]["BucketCount"][];
            loyaltyActivityOverTime?: components["schemas"]["LoyaltyActivityPoint"][];
            inactivityDistribution?: components["schemas"]["BucketCount"][];
        };
        DayCount: {
            /** Format: date */
            day?: string;
            /** Format: int64 */
            count?: number;
        };
        LoyaltyActivityPoint: {
            /** Format: date */
            day?: string;
            /** Format: int64 */
            pointsIssued?: number;
            /** Format: int64 */
            pointsRedeemed?: number;
        };
        NewVsReturningPoint: {
            /** Format: date */
            day?: string;
            /** Format: int64 */
            newCustomers?: number;
            /** Format: int64 */
            returningCustomers?: number;
        };
        TopCustomer: {
            /** Format: uuid */
            customerId?: string;
            fullName?: string;
            normalizedPhone?: string;
            /** Format: int64 */
            visits?: number;
            /** Format: int64 */
            totalSpendPaise?: number;
            /** Format: date-time */
            lastVisitAt?: string;
        };
        CustomerPage: {
            /** Format: int64 */
            total?: number;
            /** Format: int32 */
            limit?: number;
            /** Format: int32 */
            offset?: number;
            items?: components["schemas"]["CustomerSummary"][];
        };
        Visit: {
            /** Format: uuid */
            sessionId?: string;
            /** Format: date-time */
            startedAt?: string;
            sessionStatus?: string;
            /** Format: int64 */
            attributionVersion?: number;
            /** Format: int64 */
            orders?: number;
            /** Format: uuid */
            billId?: string | null;
            billStatus?: string | null;
            /** Format: int64 */
            billValuePaise?: number;
            /** Format: int64 */
            grossCapturedPaise?: number;
            /** Format: int64 */
            refundedPaise?: number;
            /** Format: int64 */
            retainedPaise?: number;
            /** Format: int64 */
            outstandingPaise?: number;
            /** Format: int32 */
            tableNumber?: number;
            attributionSource?: string;
            /** Format: date-time */
            attributedAt?: string | null;
        };
        Visits: {
            /** Format: int32 */
            limit?: number;
            /** Format: int32 */
            offset?: number;
            items?: components["schemas"]["Visit"][];
        };
        Summary: {
            /** Format: int64 */
            visits?: number;
            /** Format: int64 */
            orders?: number;
            /** Format: int64 */
            bills?: number;
            /** Format: int64 */
            billValuePaise?: number;
            /** Format: int64 */
            grossCapturedPaise?: number;
            /** Format: int64 */
            refundedPaise?: number;
            /** Format: int64 */
            retainedPaise?: number;
            /** Format: int64 */
            outstandingPaise?: number;
            /** Format: int64 */
            averageBillValuePaise?: number | null;
            /** Format: date-time */
            firstVisitAt?: string | null;
            /** Format: date-time */
            lastVisitAt?: string | null;
        };
        TimelineItem: {
            /** Format: uuid */
            id?: string;
            type?: string;
            /** Format: date-time */
            occurredAt?: string;
            title?: string;
            subtitle?: string;
            /** Format: int64 */
            amountPaise?: number;
            /** Format: int64 */
            pointsDelta?: number;
            channel?: string;
            status?: string;
            /** Format: uuid */
            referenceId?: string;
        };
        TimelinePage: {
            /** Format: int64 */
            total?: number;
            /** Format: int32 */
            limit?: number;
            /** Format: int32 */
            offset?: number;
            items?: components["schemas"]["TimelineItem"][];
        };
        OrderEntry: {
            /** Format: uuid */
            id?: string;
            /** Format: uuid */
            sessionId?: string;
            /** Format: int32 */
            batchNo?: number;
            status?: string;
            /** Format: date-time */
            placedAt?: string;
        };
        AttributionEvent: {
            /** Format: uuid */
            id?: string;
            /** Format: uuid */
            sessionId?: string;
            /** Format: uuid */
            previousCustomerId?: string | null;
            /** Format: uuid */
            customerId?: string;
            /** Format: uuid */
            actorId?: string;
            reason?: string | null;
            /** Format: int64 */
            version?: number;
            /** Format: date-time */
            createdAt?: string;
        };
        ConsentChannelSummary: {
            /** @enum {string} */
            channel?: "SMS" | "EMAIL" | "WHATSAPP" | "PUSH";
            /** Format: int64 */
            optedIn?: number;
            /** Format: int64 */
            optedOut?: number;
            /** Format: int64 */
            unset?: number;
        };
        ConsentCustomerRow: {
            /** Format: uuid */
            customerId?: string;
            normalizedPhone?: string;
            fullName?: string;
            email?: string;
            /** @enum {string} */
            channel?: "SMS" | "EMAIL" | "WHATSAPP" | "PUSH";
            /** @enum {string} */
            status?: "OPTED_IN" | "OPTED_OUT" | "UNSET";
            source?: string;
            purpose?: string;
            evidenceRef?: string;
            evidenceDescription?: string;
            initiationMode?: string;
            /** Format: uuid */
            capturedBy?: string;
            /** Format: date-time */
            capturedAt?: string;
            /** Format: date-time */
            consentedAt?: string;
            /** Format: date-time */
            revokedAt?: string;
            /** Format: date-time */
            updatedAt?: string;
        };
        ConsentOverviewPage: {
            summary?: components["schemas"]["ConsentChannelSummary"][];
            /** Format: int64 */
            total?: number;
            /** Format: int32 */
            limit?: number;
            /** Format: int32 */
            offset?: number;
            items?: components["schemas"]["ConsentCustomerRow"][];
        };
        SessionOption: {
            /** Format: uuid */
            sessionId?: string;
            /** Format: int32 */
            tableNumber?: number;
            /** Format: date-time */
            startedAt?: string;
            status?: string;
            /** Format: uuid */
            customerId?: string | null;
            /** Format: int64 */
            version?: number;
            finalized?: boolean;
        };
        Endpoint: {
            endpoint: string;
        };
    };
    responses: never;
    parameters: never;
    requestBodies: never;
    headers: never;
    pathItems: never;
}
export type $defs = Record<string, never>;
export interface operations {
    cart: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["OrderCart"];
            };
        };
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    remove: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    get: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["ReservationView"];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    update: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ReservationUpdateRequest"];
            };
        };
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["ReservationView"];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    update_1: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["TableRequest"];
            };
        };
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": {
                        [key: string]: string;
                    };
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    assign: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["TableWaiter"];
            };
        };
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    unassign: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    renameSection: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["TableSectionRename"];
            };
        };
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": {
                        [key: string]: number;
                    };
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    policy: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["ReservationLifecyclePolicy"];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    policy_1: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ReservationLifecyclePolicy"];
            };
        };
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["ReservationLifecyclePolicy"];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    read: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["ReservationDepositPolicy"];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    update_2: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ReservationDepositPolicyUpdate"];
            };
        };
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["ReservationDepositPolicy"];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    item: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
                locale: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["MenuItemTranslation"];
            };
        };
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    removeItem: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
                locale: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    category: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
                locale: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["MenuCategoryTranslation"];
            };
        };
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    removeCategory: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
                locale: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    policy_2: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["MenuLocalePolicy"];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    configure: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["MenuLocalePolicy"];
            };
        };
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["MenuLocalePolicy"];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    update_3: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["MenuItemRequest"];
            };
        };
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": {
                        [key: string]: string;
                    };
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    delete: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    category_1: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["MenuCategoryRequest"];
            };
        };
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": {
                        [key: string]: string;
                    };
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    deactivate: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    policy_3: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["LoyaltyPolicy"];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    policy_4: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["LoyaltyPolicy"];
            };
        };
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["LoyaltyPolicy"];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    getCustomer: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["CustomerDetail"];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    updateCustomer: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["UpdateCustomerRequest"];
            };
        };
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["CustomerDetail"];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    updateCustomerConsent: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
                channel: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["UpdateConsentRequest"];
            };
        };
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["ConsentItem"];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    webhook: {
        parameters: {
            query?: never;
            header?: {
                "X-Razorpay-Signature"?: string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": string;
            };
        };
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    webhook_1: {
        parameters: {
            query?: never;
            header?: {
                "X-Razorpay-Signature"?: string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": string;
            };
        };
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    seat: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["SessionSeat"];
            };
        };
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["SessionState"];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    assisted: {
        parameters: {
            query?: never;
            header: {
                "Idempotency-Key": string;
            };
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["OrderRequest"];
            };
        };
        responses: {
            /** @description Created */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["Order"];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    staffQuote: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["OrderRequest"];
            };
        };
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["OrderQuote"];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    free: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: {
            content: {
                "application/json": components["schemas"]["SessionFree"];
            };
        };
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    register: {
        parameters: {
            query?: never;
            header: {
                "X-Registration-Token": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody?: {
            content: {
                "multipart/form-data": components["schemas"]["StaffForm"];
            };
        };
        responses: {
            /** @description Created */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": {
                        [key: string]: string;
                    };
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    verify: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["StaffVerify"];
            };
        };
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": {
                        [key: string]: string;
                    };
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    send: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["StaffSend"];
            };
        };
        responses: {
            /** @description Accepted */
            202: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    start: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["Waiter"];
            };
        };
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    end: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["Waiter"];
            };
        };
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    guest: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["ServiceView"][];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    create: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ServiceCreate"];
            };
        };
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["ServiceView"];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    simulate: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["Simulation"];
            };
        };
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    start_1: {
        parameters: {
            query?: never;
            header: {
                "Idempotency-Key": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["Start"];
            };
        };
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["Checkout"];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    history: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["Order"][];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    place: {
        parameters: {
            query?: never;
            header: {
                "Idempotency-Key": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["OrderRequest"];
            };
        };
        responses: {
            /** @description Created */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["Order"];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    quote: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["OrderRequest"];
            };
        };
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["OrderQuote"];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    redeem: {
        parameters: {
            query?: never;
            header: {
                "Idempotency-Key": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["LoyaltyRedemptionRequest"];
            };
        };
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["LoyaltyRedemptionResult"];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    verify_1: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["LoyaltyOtpVerify"];
            };
        };
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["LoyaltySessionIdentity"];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    send_1: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["LoyaltyOtpSend"];
            };
        };
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["LoyaltyOtpSent"];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    heartbeat: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    recordConsent: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                channel: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["GuestConsentRequest"];
            };
        };
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["ConsentItem"];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    request: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["BillingBill"];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    resolve: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    acknowledge: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    list: {
        parameters: {
            query?: {
                from?: string;
                to?: string;
                status?: string;
                tableId?: string;
                search?: string;
                limit?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["ReservationView"][];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    create_1: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ReservationCreateRequest"];
            };
        };
        responses: {
            /** @description Created */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["ReservationView"];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    seatNow: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["SessionState"];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    markNoShow: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["ReservationView"];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    confirm: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["ReservationView"];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    confirmStaff: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": {
                        [key: string]: unknown;
                    };
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    complete: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["ReservationView"];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    cancelStaff: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["Cancellation"];
            };
        };
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": {
                        [key: string]: unknown;
                    };
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    arrive: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["SessionState"];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    subscribe: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["Subscription"];
            };
        };
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    remove_1: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["Endpoint"];
            };
        };
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    join: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                token: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["SessionJoin"];
            };
        };
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["SessionScan"];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    hold: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CreateHold"];
            };
        };
        responses: {
            /** @description Created */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["Hold"];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    start_2: {
        parameters: {
            query?: never;
            header?: {
                "Idempotency-Key"?: string;
            };
            path: {
                reservationId: string;
            };
            cookie?: never;
        };
        requestBody?: {
            content: {
                "application/json": {
                    [key: string]: unknown;
                };
            };
        };
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["DepositCheckout"];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    confirmPartner: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": {
                        [key: string]: unknown;
                    };
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    cancelPartner: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["Cancellation"];
            };
        };
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": {
                        [key: string]: unknown;
                    };
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    writeOff: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["BillingReason"];
            };
        };
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    list_1: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["Share"][];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    create_2: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["Allocation"];
            };
        };
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["Share"][];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    clear: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    pay: {
        parameters: {
            query?: never;
            header: {
                "Idempotency-Key": string;
            };
            path: {
                id: string;
                share: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["BillingManual"];
            };
        };
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["BillingPaid"];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    request_1: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: {
            content: {
                "application/json": components["schemas"]["BillingAdjust"];
            };
        };
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["BillingBill"];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    reopen: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["BillingReason"];
            };
        };
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    payments: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["BillingPayment"][];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    payment: {
        parameters: {
            query?: never;
            header: {
                "Idempotency-Key": string;
            };
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["BillingManual"];
            };
        };
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["BillingPaid"];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    password: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["AuthPassword"];
            };
        };
        responses: {
            /** @description No Content */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    refresh: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: {
                rt?: string;
            };
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["AuthAccess"];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    logout: {
        parameters: {
            query?: {
                all?: boolean;
            };
            header?: never;
            path?: never;
            cookie?: {
                rt?: string;
            };
        };
        requestBody?: never;
        responses: {
            /** @description No Content */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    login: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["AuthCredentials"];
            };
        };
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["AuthAccess"];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    forgot: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["AuthForgot"];
            };
        };
        responses: {
            /** @description Accepted */
            202: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    reassign: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["TableWaiter"];
            };
        };
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    map: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["TableView"][];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    create_3: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["TableRequest"];
            };
        };
        responses: {
            /** @description Created */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": {
                        [key: string]: string;
                    };
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    rotate: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    assign_1: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["Bulk"];
            };
        };
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    reject: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["StaffReason"];
            };
        };
        responses: {
            /** @description No Content */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    approve: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description No Content */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    invite: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["Invite"];
            };
        };
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": {
                        [key: string]: string;
                    };
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    entries: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": {
                        [key: string]: unknown;
                    }[];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    entry: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["Proposal"];
            };
        };
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    close: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["Close"];
            };
        };
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    refund: {
        parameters: {
            query?: never;
            header?: {
                "Idempotency-Key"?: string;
            };
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["DepositRefund"];
            };
        };
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": {
                        [key: string]: unknown;
                    };
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    recover: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": {
                        [key: string]: unknown;
                    };
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    refund_1: {
        parameters: {
            query?: never;
            header: {
                "Idempotency-Key": string;
            };
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["Request"];
            };
        };
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": {
                        [key: string]: string;
                    };
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    list_2: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": {
                        [key: string]: unknown;
                    }[];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    create_4: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CreateKey"];
            };
        };
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["Issued"];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    rotate_1: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["Issued"];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    items: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["MenuItem"][];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    create_5: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["MenuItemRequest"];
            };
        };
        responses: {
            /** @description Created */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": {
                        [key: string]: string;
                    };
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    image: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: {
            content: {
                "multipart/form-data": {
                    /** Format: binary */
                    image: Blob;
                };
            };
        };
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    categories: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["MenuCategory"][];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    createCategory: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["MenuCategoryRequest"];
            };
        };
        responses: {
            /** @description Created */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": {
                        [key: string]: string;
                    };
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    identify: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["Identify"];
            };
        };
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["Account"];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    adjust: {
        parameters: {
            query?: never;
            header?: {
                "Idempotency-Key"?: string;
            };
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["Adjustment"];
            };
        };
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["Entry"];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    rotate_2: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": {
                        [key: string]: string;
                    };
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    send_2: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                sessionId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CrmVerificationSend"];
            };
        };
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["CrmVerificationSent"];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    verify_2: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                sessionId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CrmVerificationComplete"];
            };
        };
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": {
                        [key: string]: number;
                    };
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    listCustomers: {
        parameters: {
            query?: {
                q?: string;
                segment?: string;
                inactiveDays?: number;
                consentChannel?: string;
                consentStatus?: string;
                vipSpendPaise?: number;
                frequentVisits?: number;
                limit?: number;
                offset?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["CustomerPage"];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    upsertCustomer: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["UpsertCustomerRequest"];
            };
        };
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["CustomerSummary"];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    enrolLoyalty: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["CustomerDetail"];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    list_3: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": {
                        [key: string]: unknown;
                    }[];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    open: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["BillingReason"];
            };
        };
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": {
                        [key: string]: unknown;
                    };
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    updatePartySize: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["SessionPartySize"];
            };
        };
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["SessionState"];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    transition: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["OrderTransition"];
            };
        };
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    cancel: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["OrderCancel"];
            };
        };
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    item_1: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["OrderTransition"];
            };
        };
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    cancel_1: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["OrderCancel"];
            };
        };
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    state: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["TableState"];
            };
        };
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    suspend: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description No Content */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    assign_2: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ServiceAssign"];
            };
        };
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    available: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["MenuAvailability"];
            };
        };
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    summary: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["TableSummary"];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    list_4: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": {
                        [key: string]: unknown;
                    }[];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    current: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["SessionState"];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    guest_1: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["Share"][];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    list_5: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": {
                        [key: string]: unknown;
                    }[];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    menu: {
        parameters: {
            query?: {
                locale?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["MenuCategory"][];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    suggestions: {
        parameters: {
            query?: {
                itemId?: string;
                locale?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["MenuSuggestion"][];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    get_1: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["LoyaltySessionIdentity"];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    unlink: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    preview: {
        parameters: {
            query?: {
                points?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["LoyaltyRedemptionPreview"];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    code: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": {
                        [key: string]: string;
                    };
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    cart_1: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["OrderLine"][];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    clear_1: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    guest_2: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["BillingBill"];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    summary_1: {
        parameters: {
            query?: {
                date?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["ReservationSummary"];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    availability: {
        parameters: {
            query: {
                startAt: string;
                durationMinutes?: number;
                partySize: number;
                section?: string;
                excludeReservationId?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["ReservationAvailableTable"][];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    key: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": {
                        [key: string]: string;
                    };
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    scan: {
        parameters: {
            query?: never;
            header?: {
                "X-Session-Token"?: string;
            };
            path: {
                token: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["SessionScan"];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    receipt: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                token: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["BillingReceipt"];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    pdf: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                token: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/pdf": string;
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    availability_1: {
        parameters: {
            query: {
                startAt: string;
                endAt: string;
                partySize: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["Available"][];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    staff: {
        parameters: {
            query?: {
                tableId?: string;
                status?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["Order"][];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    read_1: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["MenuCategory"][];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    queue: {
        parameters: {
            query?: {
                includeCompleted?: boolean;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["KitchenOrder"][];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    metrics: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["KitchenMetrics"];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    list_6: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["BillingBill"][];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    staff_1: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["BillingBill"];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    paymentsForBills: {
        parameters: {
            query?: {
                billIds?: string[];
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["BillingPayment"][];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    me: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["AuthMe"];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    setup: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["TenantSetup"];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    qr: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "image/png": string;
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    waiterWorkloads: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["WaiterWorkload"][];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    waiterWorkloads_1: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["WaiterWorkload"][];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    sections: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["TableSectionSummary"][];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    sections_1: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["TableSectionSummary"][];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    map_1: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["TableView"][];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    list_7: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["StaffView"][];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    document: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": {
                        [key: string]: string;
                    };
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    summary_2: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": {
                        [key: string]: number;
                    };
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    pending: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["StaffView"][];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    list_8: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["ServiceView"][];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    list_9: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["ServiceView"][];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    get_2: {
        parameters: {
            query?: {
                from?: string;
                to?: string;
                limit?: number;
                offset?: number;
            };
            header?: {
                Accept?: string;
            };
            path: {
                kind: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": Record<string, never>;
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    list_10: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": {
                        [key: string]: unknown;
                    }[];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    account: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["Account"];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    entries_1: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["Entry"][];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    summary_3: {
        parameters: {
            query?: {
                from?: string;
                to?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["DashboardSummary"];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    segments: {
        parameters: {
            query?: {
                inactiveDays?: number;
                vipSpendPaise?: number;
                frequentVisits?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["SegmentList"];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    overview: {
        parameters: {
            query?: {
                from?: string;
                to?: string;
                inactiveDays?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["CrmOverview"];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    transactions: {
        parameters: {
            query?: {
                limit?: number;
                offset?: number;
            };
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["Visits"];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    summary_4: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["Summary"];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    getTimeline: {
        parameters: {
            query?: {
                limit?: number;
                offset?: number;
            };
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["TimelinePage"];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    orders: {
        parameters: {
            query?: {
                limit?: number;
                offset?: number;
            };
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["OrderEntry"][];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    getCustomerConsents: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["ConsentItem"][];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    history_1: {
        parameters: {
            query?: {
                limit?: number;
                offset?: number;
            };
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["AttributionEvent"][];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    listConsents: {
        parameters: {
            query?: {
                channel?: string;
                status?: string;
                limit?: number;
                offset?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["ConsentOverviewPage"];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    sessions: {
        parameters: {
            query?: {
                limit?: number;
                offset?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "*/*": components["schemas"]["SessionOption"][];
                };
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    revoke: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description No Content */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description ProblemDetail with stable code; validation, authorization, missing object, state conflict or rate limit as applicable */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
}
