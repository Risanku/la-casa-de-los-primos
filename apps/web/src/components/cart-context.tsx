"use client";

import Link from "next/link";
import { publicPrice } from "./pricing";
import { ShoppingBag } from "lucide-react";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode
} from "react";

export type CartProduct = {
  id: string;
  name: string;
  description?: string | null;
  imageUrl?: string | null;
  price: number | string;
  stock: number;
};

export type CartLine = Omit<CartProduct, "price"> & {
  price: number;
  quantity: number;
};

type CartContextType = {
  cart: CartLine[];
  count: number;
  total: number;
  ready: boolean;
  add: (product: CartProduct) => void;
  change: (id: string, delta: number) => void;
  remove: (id: string) => void;
  clear: () => void;
};

const CartContext = createContext<CartContextType | null>(null);
const STORAGE_KEY = "primos_cart_v2";

export const money = (value: number) =>
  new Intl.NumberFormat("es-UY", {
    style: "currency",
    currency: "UYU",
    minimumFractionDigits: 2
  }).format(value);

export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<CartLine[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const saved = JSON.parse(
        localStorage.getItem(STORAGE_KEY) || "[]"
      );

      if (Array.isArray(saved)) {
        setCart(saved.filter(x =>
          x &&
          typeof x.id === "string" &&
          typeof x.name === "string" &&
          Number.isInteger(x.quantity) &&
          x.quantity > 0 &&
          Number.isInteger(x.stock) &&
          x.stock > 0 &&
          Number.isFinite(Number(x.price)) &&
          Number(x.price) >= 0
        ).map(x => ({
          ...x,
          price: Number(x.price),
          quantity: Math.min(x.quantity, x.stock)
        })));
      }
    } catch {
      setCart([]);
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // El carrito sigue funcionando durante la sesion.
    }
  }, [cart, ready]);

  function add(product: CartProduct) {
    const price = publicPrice(product.price);

    if (
      !Number.isInteger(product.stock) ||
      product.stock <= 0 ||
      !Number.isFinite(price) ||
      price < 0
    ) return;

    setCart(current => {
      const found = current.find(x => x.id === product.id);

      if (found) {
        return current.map(x =>
          x.id === product.id
            ? {
                ...x,
                ...product,
                price,
                quantity: Math.min(x.quantity + 1, product.stock)
              }
            : x
        );
      }

      return [...current, {
        ...product,
        price,
        quantity: 1
      }];
    });
  }

  function change(id: string, delta: number) {
    if (!Number.isInteger(delta)) return;

    setCart(current =>
      current.map(x =>
        x.id === id
          ? {
              ...x,
              quantity: Math.min(x.quantity + delta, x.stock)
            }
          : x
      ).filter(x => x.quantity > 0)
    );
  }

  function remove(id: string) {
    setCart(current => current.filter(x => x.id !== id));
  }

  function clear() {
    setCart([]);
  }

  const count = cart.reduce((sum, x) => sum + x.quantity, 0);
  const total = cart.reduce(
    (sum, x) => sum + Math.round(x.price * 100) * x.quantity,
    0
  ) / 100;

  return (
    <CartContext.Provider value={{
      cart, count, total, ready, add, change, remove, clear
    }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);

  if (!context) {
    throw new Error("CartProvider no encontrado");
  }

  return context;
}

export function CartButton() {
  const { count } = useCart();

  return (
    <Link
      href="/carrito"
      aria-label={`Carrito: ${count} productos`}
      className="relative rounded-full bg-[#77772f] p-3 text-white"
    >
      <ShoppingBag size={20}/>
      {count > 0 && (
        <span className="absolute -right-1 -top-1 grid min-h-5 min-w-5 place-items-center rounded-full bg-[#303216] px-1 text-xs font-black text-white">
          {count}
        </span>
      )}
    </Link>
  );
}
