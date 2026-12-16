const products = [
  { name: "Premios naturales", stock: 20, price: 290, active: true },
  { name: "Juguete interactivo", stock: 12, price: 690, active: true },
  { name: "Correa de paseo", stock: 8, price: 890, active: true }
];

export default function AdminPage(){
  return <main className="min-h-screen bg-[#f2efe5] py-12"><div className="container"><div className="flex flex-wrap items-end justify-between gap-5"><div><span className="font-black uppercase tracking-[.2em] text-[#77772f]">Administración</span><h1 className="display mt-2 text-5xl font-bold">Productos y pedidos</h1></div><button className="button bg-[#303216] text-white">Nuevo producto</button></div>
  <div className="mt-10 grid gap-5 md:grid-cols-3"><div className="rounded-3xl bg-white p-6"><p className="text-sm font-bold text-black/45">Pedidos pendientes</p><strong className="mt-2 block text-4xl">0</strong></div><div className="rounded-3xl bg-white p-6"><p className="text-sm font-bold text-black/45">Productos activos</p><strong className="mt-2 block text-4xl">3</strong></div><div className="rounded-3xl bg-white p-6"><p className="text-sm font-bold text-black/45">Stock bajo</p><strong className="mt-2 block text-4xl">0</strong></div></div>
  <section className="mt-8 overflow-hidden rounded-3xl bg-white"><div className="flex items-center justify-between border-b p-6"><h2 className="text-2xl font-black">Productos</h2><input className="rounded-full border px-4 py-2" placeholder="Buscar producto"/></div><div className="overflow-x-auto"><table className="w-full text-left"><thead className="bg-black/[.03] text-xs uppercase tracking-wider text-black/45"><tr><th className="p-5">Producto</th><th className="p-5">Precio</th><th className="p-5">Stock</th><th className="p-5">Estado</th><th className="p-5"></th></tr></thead><tbody>{products.map(p=><tr key={p.name} className="border-t"><td className="p-5 font-bold">{p.name}</td><td className="p-5">$ {p.price}</td><td className="p-5">{p.stock}</td><td className="p-5"><span className="rounded-full bg-green-100 px-3 py-1 text-sm font-bold text-green-800">Activo</span></td><td className="p-5 text-right"><button className="font-bold text-[#77772f]">Editar</button></td></tr>)}</tbody></table></div></section>
  <section className="mt-8 rounded-3xl bg-white p-8"><h2 className="text-2xl font-black">Pedidos recientes</h2><p className="mt-4 text-black/50">Los pedidos aparecerán aquí cuando se conecte la base de datos y Mercado Pago.</p></section>
  </div></main>;
}
