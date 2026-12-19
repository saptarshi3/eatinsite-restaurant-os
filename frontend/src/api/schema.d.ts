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
    "/api/admin/tables/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        put: operations["update"];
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
        put: operations["update_1"];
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
        put: operations["category"];
        post?: never;
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        delete: operations["deactivate"];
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
        post: operations["webhook"];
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
        get: operations["list"];
        put?: never;
        post: operations["create_1"];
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
        post: operations["create_2"];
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
        post: operations["refund"];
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
        post: operations["create_3"];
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
        post: operations["rotate_1"];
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
        get: operations["list_1"];
        put?: never;
        /** @description OWNER or MANAGER of the authenticated restaurant. All object IDs are tenant-scoped. */
        post: operations["open"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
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
        patch: operations["item"];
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
        get: operations["list_2"];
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
        get: operations["list_3"];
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
        get: operations["read"];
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
    "/api/bills": {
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
        get: operations["list_5"];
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
        get: operations["summary_1"];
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
        get: operations["list_6"];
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
        get: operations["list_7"];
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
        get: operations["get"];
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
        get: operations["list_8"];
        put?: never;
        post?: never;
        delete?: never;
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
            paidAt?: string;
            /** Format: int64 */
            paidPaise?: number;
            /** Format: int64 */
            duePaise?: number;
            totals?: components["schemas"]["BillTotals"];
            lines?: components["schemas"]["BillCharge"][];
            receiptUrl?: string;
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
            method: "CASH" | "CARD";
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
            /** Format: int64 */
            refundedPaise?: number;
            capturedUnallocated?: boolean;
        };
        BillingAdjust: {
            /** Format: int64 */
            discountPaise?: number;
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
            role: "OWNER" | "MANAGER" | "CASHIER" | "WAITER";
        };
        Proposal: {
            /** Format: int64 */
            proposedDeltaPaise?: number;
            reason: string;
        };
        Close: {
            accountingReviewRequired?: boolean;
        };
        Request: {
            /** Format: int64 */
            amountPaise?: number;
            reason: string;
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
        AuthMe: {
            /** Format: uuid */
            userId?: string;
            /** Format: uuid */
            restaurantId?: string;
            role?: string;
            name?: string;
            restaurantName?: string;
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
    category: {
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
            header?: never;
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
    list: {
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
    create_1: {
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
    create_2: {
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
    create_3: {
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
    rotate_1: {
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
    item: {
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
    list_3: {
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
    summary_1: {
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
    get: {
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
}
