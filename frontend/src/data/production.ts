// Production live views start empty and receive authenticated restaurant data.
export const RESTAURANT: typeof import('./seed').RESTAURANT = {
 name: 'Restaurant', slug: 'restaurant', city: '', branch: '', address: '', phone: '',
 brand: 'eatinsite', tagline: '', description: '', gstRate: 0, inviteCode: '', demoOtp: '',
 kitchenOpens: '', kitchenCloses: '', hours: { openMinutes: 0, closeMinutes: 0 }
};
export const seedTables: typeof import('./seed').seedTables = () => [];
export const seedUsers: typeof import('./seed').seedUsers = () => [];
export const seedMenu: typeof import('./seed').seedMenu = () => [];
export const seedOrders: typeof import('./seed').seedOrders = () => [];
export const seedRequests: typeof import('./seed').seedRequests = () => [];
export const seedBills: typeof import('./seed').seedBills = () => [];
export const seedPayments: typeof import('./seed').seedPayments = () => [];
export const seedActivity: typeof import('./seed').seedActivity = () => [];
export const seedWeeklySales: typeof import('./seed').seedWeeklySales = () => [];
