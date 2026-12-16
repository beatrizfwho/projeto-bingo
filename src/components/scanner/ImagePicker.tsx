"use client";

import { useRef, useState } from "react";
import { AlertCircle, Camera, ImageIcon, Lightbulb } from "lucide-react";
import { Button } from "@/components/ui/Button";

export interface ImagePickerProps {
  onImageSelected: (imageUrl: string, imageElement: HTMLImageElement) => void;
  onFallbackManual: () => void;
}

const MAX_FILE_SIZE_BYTES = 20 * 1024 * 1024; // 20 MB

export function ImagePicker({
  onImageSelected,
  onFallbackManual,
}: ImagePickerProps) {
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [isReading, setIsReading] = useState(false);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setError(null);

    if (!file.type.startsWith("image/")) {
      setError("Arquivo inválido. Escolha uma foto (JPG, PNG ou WebP).");
      return;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      setError("A imagem é muito grande (máximo de 20 MB). Tente outra foto.");
      return;
    }

    setIsReading(true);
    const objectUrl = URL.createObjectURL(file);
    const img = new window.Image();

    img.onload = () => {
      setIsReading(false);
      if (img.naturalWidth < 100 || img.naturalHeight < 100) {
        URL.revokeObjectURL(objectUrl);
        setError("A imagem tem resolução muito baixa. Tire uma foto mais próxima.");
        return;
      }
      onImageSelected(objectUrl, img);
    };

    img.onerror = () => {
      setIsReading(false);
      URL.revokeObjectURL(objectUrl);
      setError(
        "Não foi possível abrir esta imagem. Tente escolher outra foto ou preencher manualmente."
      );
    };

    img.src = objectUrl;
  };

  return (
    <div className="space-y-4">
      <div className="print-sheet rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="text-center space-y-2">
          <div className="mx-auto flex h-16 w-16 -rotate-3 items-center justify-center rounded-xl border-2 border-ink bg-riso-yellow text-ink">
            <Camera className="h-8 w-8" aria-hidden="true" />
          </div>
          <h2 className="font-display text-lg sm:text-xl uppercase text-ink">
            Fotografe sua cartela
          </h2>
          <p className="text-sm text-ink-soft max-w-md mx-auto">
            A leitura assistida ajuda a preencher os números mais rápido. Você
            poderá revisar e corrigir tudo antes de salvar.
          </p>
        </div>

        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleFileChange}
          className="sr-only"
          aria-label="Abrir câmera para fotografar cartela"
        />

        <input
          ref={galleryInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="sr-only"
          aria-label="Escolher imagem da galeria"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Button
            variant="primary"
            size="lg"
            fullWidth
            disabled={isReading}
            onClick={() => cameraInputRef.current?.click()}
          >
            <Camera className="h-5 w-5" aria-hidden="true" />
            {isReading ? "Carregando foto..." : "Usar câmera"}
          </Button>

          <Button
            variant="secondary"
            size="lg"
            fullWidth
            disabled={isReading}
            onClick={() => galleryInputRef.current?.click()}
          >
            <ImageIcon className="h-5 w-5" aria-hidden="true" />
            Escolher da galeria
          </Button>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border-2 border-ink bg-riso-pink/65 p-3.5 text-sm font-bold text-ink"
          >
            <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <div className="rounded-xl border-2 border-dashed border-ink/35 bg-paper p-4 space-y-2">
          <p className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-ink uppercase tracking-wide">
            <Lightbulb className="h-4 w-4 text-riso-blue" aria-hidden="true" />
            Dicas para melhor leitura
          </p>
          <ul className="space-y-1 text-xs sm:text-sm text-ink-soft list-disc pl-5">
            <li>Deixe a cartela em um local bem iluminado e sem sombras fortes.</li>
            <li>Enquadre todos os quatro cantos da grade de números.</li>
            <li>
              Na primeira utilização do leitor, é necessária conexão com a
              internet.
            </li>
          </ul>
        </div>
      </div>

      <div className="text-center">
        {/* Pode quebrar em duas linhas: em telas estreitas a frase não cabe numa só */}
        <Button
          variant="ghost"
          size="sm"
          onClick={onFallbackManual}
          className="max-w-full py-2 text-center leading-tight"
        >
          Prefere digitar? Preencher manualmente
        </Button>
      </div>
    </div>
  );
}
