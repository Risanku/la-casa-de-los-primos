import { BadRequestException, Body, Controller, Headers, Post, Query } from "@nestjs/common";
import { MercadoPagoConfig, Payment, Preference } from "mercadopago";
import { PrismaService } from "./prisma.service";

type CheckoutDto={customerName:string;customerPhone:string;customerEmail?:string;deliveryMethod:"DELIVERY"|"PICKUP";address?:string;notes?:string;items:{productId:string;quantity:number}[]};

@Controller("checkout")
export class CheckoutController {
  constructor(private readonly prisma:PrismaService){}

  @Post()
  async create(@Body() body:CheckoutDto){
    if(!body.customerName||!body.customerPhone||!body.items?.length) throw new BadRequestException("Faltan datos del pedido");
    if(body.deliveryMethod==="DELIVERY"&&!body.address) throw new BadRequestException("La dirección es obligatoria para envíos");
    const ids=body.items.map(x=>x.productId); const products=await this.prisma.product.findMany({where:{id:{in:ids},active:true}});
    const lines=body.items.map(line=>{const p=products.find(x=>x.id===line.productId); if(!p||line.quantity<1||line.quantity>p.stock) throw new BadRequestException("Producto o cantidad no disponible"); const price=Number(p.price); return {product:p,quantity:line.quantity,unitPrice:price,subtotal:price*line.quantity};});
    const subtotal=lines.reduce((s,x)=>s+x.subtotal,0); const shippingCost=0; const total=subtotal+shippingCost;
    const order=await this.prisma.order.create({data:{customerName:body.customerName,customerPhone:body.customerPhone,customerEmail:body.customerEmail,deliveryMethod:body.deliveryMethod,address:body.address,notes:body.notes,subtotal,shippingCost,total,items:{create:lines.map(x=>({productId:x.product.id,name:x.product.name,quantity:x.quantity,unitPrice:x.unitPrice,subtotal:x.subtotal}))}},include:{items:true}});
    const accessToken=process.env.MERCADOPAGO_ACCESS_TOKEN; if(!accessToken) throw new BadRequestException("Mercado Pago todavía no está configurado");
    const client=new MercadoPagoConfig({accessToken}); const preference=new Preference(client); const site=process.env.PUBLIC_SITE_URL || "http://localhost:3000";
    const response=await preference.create({body:{external_reference:order.id,items:order.items.map(x=>({id:x.productId,title:x.name,quantity:x.quantity,unit_price:Number(x.unitPrice),currency_id:"UYU"})),payer:{name:body.customerName,email:body.customerEmail},back_urls:{success:`${site}/compra/exito`,pending:`${site}/compra/pendiente`,failure:`${site}/compra/error`},auto_return:"approved",notification_url:`${site.replace(":3000",":4000")}/api/checkout/webhook`}});
    await this.prisma.order.update({where:{id:order.id},data:{mercadoPagoId:response.id}}); return {orderId:order.id,checkoutUrl:response.init_point};
  }

  @Post("webhook")
  async webhook(@Query("data.id") paymentId:string,@Headers("x-signature") _signature?:string){
    if(!paymentId||!process.env.MERCADOPAGO_ACCESS_TOKEN) return {received:true};
    const client=new MercadoPagoConfig({accessToken:process.env.MERCADOPAGO_ACCESS_TOKEN}); const payment=await new Payment(client).get({id:paymentId});
    if(payment.external_reference){await this.prisma.order.update({where:{id:payment.external_reference},data:{mercadoPagoPaymentId:String(payment.id),mercadoPagoStatus:payment.status,status:payment.status==="approved"?"PAID":"PENDING_PAYMENT"}});}
    return {received:true};
  }
}
