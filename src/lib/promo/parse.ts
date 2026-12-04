import { Promo } from "./types";
import { PromoCode } from "@prisma/client";


export function toPromo(row: PromoCode): Promo | null {

  switch (row.kind) {  

    case "FIXED":
      if (row.amountCents === null) {        
        return null;                          
      }
      if (row.amountCents <= 0) {             
        return null;
      }
      return { kind: "FIXED", code: row.code, amountCents: row.amountCents };  // tout va bien

     case "PERCENTAGE":
        if(row.percent === null)  {
         return null;
     }
        if (row.percent < 1 || row.percent > 100) {
        return null
     }
     return {kind: "PERCENTAGE", code: row.code, percent: row.percent }

     case "FREE_SHIPPING":     
 
     return { kind: "FREE_SHIPPING", code: row.code }

    }

}