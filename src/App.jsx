import { useEffect } from "react";
import Header from "./components/Header";
import Hero from "./components/Hero";
import Marcas from "./components/Marcas";
import Equipamentos from "./components/Equipamentos";
import SuporteCompleto from "./components/SuporteCompleto";
import ChamadoTecnico from "./components/ChamadoTecnico";
import Contato from "./components/Contato";
import Empresa from "./components/Empresa";
import Footer from "./components/Footer";
import AdminCatalogos from "./components/admin/AdminCatalogos";
import AdminGarantias from "./pages/AdminGarantias";
import CatalogosPage from "./pages/CatalogosPage";
import ConsultaGarantia from "./pages/ConsultaGarantia";
import Denuncia from "./pages/Denuncia";
import useRoute from "./hooks/useRoute";
import { scrollToHash } from "./utils/scroll";
import Catalogos from "./Catalogos";

export default function App() {
  const { isCatalogos, isAdmin, isAdminWarranties, isHome, hash } = useRoute();
  const isWarrantyQuery = window.location.hash === "#/consulta-garantia";
  const isReport = window.location.hash === "#/denuncia";

  useEffect(() => {
    if (isAdmin || isCatalogos || isAdminWarranties || isWarrantyQuery || isReport) {
      window.scrollTo(0, 0);
    } else if (isHome && hash && hash.startsWith("#")) {
      setTimeout(() => scrollToHash(hash), 50);
    }
  }, [isAdmin, isCatalogos, isHome, hash, isAdminWarranties, isWarrantyQuery, isReport]);

  if (isAdmin) return <AdminCatalogos />;
  if (isAdminWarranties) return <AdminGarantias />;
  if (isCatalogos) return <CatalogosPage />;
  if (isWarrantyQuery) return <ConsultaGarantia />;
  if (isReport) return <Denuncia />;

  return (
    <>
      <Header />
      <main>
        <Hero />
        <Marcas />
        <Equipamentos />
        <Catalogos showCategoryLinks={false} />
        <SuporteCompleto />
        <ChamadoTecnico />
        <Contato />
        <Empresa />
      </main>
      <Footer />
    </>
  );
}
