import React, { useState } from "react";
import { AuthProvider } from "./context/AuthContext";
import { CartProvider } from "./context/CartContext";
import Login from "./pages/Login";
import Catalogo from "./pages/Catalogo";
import Carrito from "./pages/Carrito";

function App() {
  const [vistaActual, setVistaActual] = useState("catalogo");

  return (
    <AuthProvider>
      <CartProvider>
        <div className="App">
          <nav style={{ padding: "10px 20px", background: "#2c3e50", color: "#fff", display: "flex", gap: "15px", alignItems: "center" }}>
            <strong style={{ fontSize: "18px" }}>BikeStore</strong>
            <button onClick={() => setVistaActual("catalogo")}>Catálogo</button>
            <button onClick={() => setVistaActual("carrito")}>Ver Carrito</button>
            <button onClick={() => setVistaActual("login")}>Iniciar Sesión</button>
          </nav>

          <main style={{ padding: "20px" }}>
            {vistaActual === "catalogo" && <Catalogo />}
            {vistaActual === "carrito" && <Carrito onIrACheckout={() => alert("Próximo paso: Checkout")} />}
            {vistaActual === "login" && <Login />}
          </main>
        </div>
      </CartProvider>
    </AuthProvider>
  );
}

export default App;