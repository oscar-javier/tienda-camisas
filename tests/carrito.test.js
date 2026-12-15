const { describe, test } = require("node:test");
const assert = require("node:assert/strict");

const carritoApi = require("../js/carrito.js");
const supabaseApi = require("../js/supabase.js");

describe("Dominio del carrito y estrategias de descuento (js/carrito.js)", () => {
  const productoBase = {
    id: "p1",
    name: "Camisa Clásica",
    price: 400,
    design: "original",
    colors: ["Blanco", "Negro"],
    sizes: ["S", "M", "L", "XL"],
  };

  test("agrega ítems válidos, acumula cantidades y notifica a los observadores", () => {
    const carrito = [];
    const eventos = [];
    const desuscribir = carritoApi.suscribir((payload) => eventos.push(payload));

    const res1 = carritoApi.agregarItem(
      carrito,
      { pid: "p1", color: "Blanco", size: "M", design: "original", text: "HN", qty: 2 },
      { producto: productoBase },
    );
    const res2 = carritoApi.agregarItem(
      carrito,
      { pid: "p1", color: "Blanco", size: "M", design: "original", text: "HN", qty: 3 },
      { producto: productoBase },
    );
    desuscribir();

    assert.equal(res1.ok, true);
    assert.equal(res2.ok, true);
    assert.equal(carrito.length, 1);
    assert.equal(carrito[0].qty, 5);
    assert.equal(eventos.length, 2);
    assert.equal(eventos[1].totalUnidades, 5);
  });

  test("rechaza color o talla no disponibles en el producto", () => {
    const carrito = [];
    const sinColor = carritoApi.agregarItem(
      carrito,
      { pid: "p1", color: "Verde", size: "M", qty: 1 },
      { producto: productoBase },
    );
    const sinTalla = carritoApi.agregarItem(
      carrito,
      { pid: "p1", color: "Blanco", size: "XXXL", qty: 1 },
      { producto: productoBase },
    );

    assert.equal(sinColor.ok, false);
    assert.equal(sinTalla.ok, false);
    assert.equal(carrito.length, 0);
  });

  test("calcula desglose con cupón activo, envío gratis y puntos canjeados", () => {
    const carrito = [{ pid: "p1", color: "Negro", size: "M", design: "original", text: "", qty: 3 }];
    const cupones = [{ code: "CATRACHO15", pct: 15, active: true }];
    const usuario = { verified: true, points: 1000 };

    const desglose = carritoApi.calcularDesglose(carrito, {
      coupon: "catracho15",
      redeem: 200,
      u: usuario,
      resolverProducto: () => productoBase,
      cuponesDisponibles: cupones,
    });

    assert.equal(desglose.subtotal, 1200);
    assert.equal(desglose.cd, 180);
    assert.equal(desglose.usedPts, 200);
    assert.equal(desglose.pr, 20);
    assert.equal(desglose.ship, 0);
    assert.equal(desglose.total, 1000);
  });

  test("sanitizarMetadatosPago elimina PAN, CVV y vencimiento", () => {
    const pago = carritoApi.sanitizarMetadatosPago({
      method: "card",
      provider: "estampa_demo_simulator",
      paymentReference: "sim_pay_abc123",
      paymentStatus: "autorizado",
      brand: "Visa",
      last4: "4242",
      card: "4242424242424242",
      cvv: "123",
      exp: "12/30",
    });

    assert.deepEqual({ ...pago }, {
      method: "card",
      provider: "estampa_demo_simulator",
      paymentReference: "sim_pay_abc123",
      paymentStatus: "autorizado",
      brand: "Visa",
      last4: "4242",
    });
    assert.equal(Object.isFrozen(pago), true);
  });
});

describe("Capa Repository con dobles de prueba mocks/stubs (js/supabase.js)", () => {
  test("pedidosRepo.crear ejecuta el RPC transaccional cuando hay sesión activa", async () => {
    let llamadaRpc = null;
    const stubCliente = {
      auth: {
        async getSession() {
          return { data: { session: { user: { id: "user-123" } } }, error: null };
        },
      },
      async rpc(nombre, params) {
        llamadaRpc = { nombre, params };
        return { data: { order_id: "ord-999" }, error: null };
      },
    };

    const { pedidosRepo } = supabaseApi.crearRepositorios(stubCliente);
    const resultado = await pedidosRepo.crear({
      items: [{ product_id: "prod-1", quantity: 2 }],
      total: 800,
      shipping_address: "San Pedro Sula",
      payment_reference: "sim_pay_abc123",
      payment_provider: "estampa_demo_simulator",
      payment_status: "pendiente",
      card_last4: "4242",
    });

    assert.equal(resultado.ok, true);
    assert.equal(llamadaRpc.nombre, "crear_pedido_seguro");
    assert.equal(llamadaRpc.params.p_total, 800);
    assert.equal(llamadaRpc.params.p_payment_reference, "sim_pay_abc123");
    assert.equal(llamadaRpc.params.p_payment_provider, "estampa_demo_simulator");
    assert.equal(llamadaRpc.params.p_payment_status, "pendiente");
    assert.equal(llamadaRpc.params.p_card_last4, "4242");
  });

  test("pedidosRepo.crear maneja errores de red sin lanzar excepciones no controladas", async () => {
    const stubClienteErrorRed = {
      auth: {
        async getSession() {
          return { data: { session: { user: { id: "user-123" } } }, error: null };
        },
      },
      async rpc() {
        throw new Error("Failed to fetch");
      },
    };

    const { pedidosRepo } = supabaseApi.crearRepositorios(stubClienteErrorRed);
    const resultado = await pedidosRepo.crear({
      items: [{ product_id: "prod-1", quantity: 1 }],
      total: 400,
      shipping_address: "Col. Trejo",
    });

    assert.equal(resultado.ok, false);
    assert.match(resultado.error, /Failed to fetch/);
  });

  test("productosRepo.listar devuelve null ante fallo del servidor sin romper la app", async () => {
    const stubClienteFalloDb = {
      from() {
        return {
          select() {
            return {
              async order() {
                return { data: null, error: { message: "connection timeout" } };
              },
            };
          },
        };
      },
    };

    const { productosRepo } = supabaseApi.crearRepositorios(stubClienteFalloDb);
    const productos = await productosRepo.listar();
    assert.equal(productos, null);
  });
});
