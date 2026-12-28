import { PRIMARY } from "./shared";

type Props = {
  open: boolean;
  onShop: () => void;
  onClose: () => void;
};

// Va arriba, bajo la barra: abajo están el botón Agregar y el aviso de Deshacer. La barra (z-40) y los
// diálogos quedan por encima. La región queda siempre montada para que los lectores de pantalla
// anuncien el aviso.
export default function ShopHint({ open, onShop, onClose }: Props) {
  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 top-[4.5rem] z-30 flex justify-center px-4">
      {open && (
        <div className="pointer-events-auto flex w-full max-w-md flex-col gap-2 rounded-xl border border-blue bg-bg-dark p-3 text-sm text-fg shadow-2xl">
          <div className="flex items-start gap-2">
            <p className="min-w-0 flex-1">¿Estás comprando? Usa Modo compra para ver tu avance y guardar la compra.</p>
            <button
              type="button"
              aria-label="Cerrar aviso"
              onClick={onClose}
              className="size-11 flex-none rounded-lg text-lg text-fg-dark hover:bg-bg-highlight hover:text-fg"
            >
              <span aria-hidden="true">×</span>
            </button>
          </div>
          <button type="button" onClick={onShop} className={PRIMARY}>
            Ir a Modo compra
          </button>
        </div>
      )}
    </div>
  );
}
