self.addEventListener("push",event=>{
 let payload={title:"Restaurant service",body:"A service request is waiting",url:"/waiter/requests"};
 try{payload={...payload,...event.data.json()};}catch{}
 event.waitUntil(self.registration.showNotification(payload.title,{body:payload.body,tag:"restaurant-service",data:{url:"/waiter/requests"}}));
});
self.addEventListener("notificationclick",event=>{
 event.notification.close();
 event.waitUntil(clients.matchAll({type:"window",includeUncontrolled:true}).then(windows=>{
  const existing=windows.find(w=>new URL(w.url).origin===self.location.origin);
  return existing?existing.navigate("/waiter/requests").then(w=>w.focus()):clients.openWindow("/waiter/requests");
 }));
});
