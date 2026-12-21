import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { isApiError } from '../../api/client';
import { getCart, updateCartItem } from '../../api/endpoints';
import { Button } from '../../components/ui/Button';

/** Acceptance is explicit: updating an expectation never submits an order. */
export function PriceChangeNotice({error}:{error:unknown}){
 const [busy,setBusy]=useState(false);const [message,setMessage]=useState('');const client=useQueryClient();
 if(!isApiError(error)||error.model.code!=='PRICE_CHANGED')return null;
 const refresh=async()=>{
  if(busy)return;setBusy(true);setMessage('');
  try{
   const cart=await getCart();
   for(const item of cart.items)await updateCartItem(item.menuItemId,{quantity:item.quantity,notes:item.notes??''});
   await Promise.all(['menu','cart','order-quote'].map(key=>client.invalidateQueries({queryKey:[key]})));
  }catch{setMessage('Could not refresh prices. Please try again.');}finally{setBusy(false);}
 };
 return <section role="alert" className="rounded-qr-card border p-4"><p>Dish prices or tax settings changed. Review a fresh estimate before ordering.</p><Button disabled={busy} onClick={()=>void refresh()}>Review updated prices</Button>{message&&<p>{message}</p>}</section>;
}
