import { Controller, Get } from "@nestjs/common";
import { PrismaService } from "./prisma.service";

@Controller("products")
export class ProductsController {
  constructor(private readonly prisma:PrismaService){}
  @Get() list(){return this.prisma.product.findMany({where:{active:true},orderBy:[{featured:"desc"},{name:"asc"}]});}
}
