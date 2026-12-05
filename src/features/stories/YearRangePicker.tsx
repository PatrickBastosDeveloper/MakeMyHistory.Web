import { useState } from 'react';
import { Button } from '../../components/Button';

type YearRangePickerProps = {
  /** Anos disponíveis, do mais recente para o mais antigo. */
  years: number[];
  onApply: (fromYear: number, toYear: number) => void;
};

/**
 * Seleção por intervalo de anos (inclusivo).
 *
 * Começa fechado de propósito: dois selects com mais de cem opções ocupam o
 * espaço que a lista de memórias precisa no celular. Quem seleciona por ano
 * individualmente nunca abre este bloco.
 */
export function YearRangePicker({ years, onApply }: YearRangePickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [fromYear, setFromYear] = useState<string>('');
  const [toYear, setToYear] = useState<string>('');

  if (years.length === 0) return null;

  const newest = years[0];
  const oldest = years[years.length - 1];

  const handleApply = () => {
    const from = Number(fromYear || oldest);
    const to = Number(toYear || newest);

    if (!Number.isInteger(from) || !Number.isInteger(to)) return;

    onApply(from, to);
    setIsOpen(false);
  };

  return (
    <div className="year-range">
      <Button
        type="button"
        variant="ghost"
        className="selection-toolbar__action"
        onClick={() => setIsOpen((current) => !current)}
        aria-expanded={isOpen}
      >
        {isOpen ? 'Fechar período' : 'Escolher período'}
      </Button>

      {isOpen ? (
        <div className="year-range__panel">
          <div className="year-range__fields">
            <label className="year-range__field">
              <span className="year-range__label">De</span>
              <select
                className="year-range__select"
                value={fromYear || String(oldest)}
                onChange={(event) => setFromYear(event.target.value)}
              >
                {years.map((year) => (
                  <option key={year} value={year}>{year}</option>
                ))}
              </select>
            </label>

            <label className="year-range__field">
              <span className="year-range__label">Até</span>
              <select
                className="year-range__select"
                value={toYear || String(newest)}
                onChange={(event) => setToYear(event.target.value)}
              >
                {years.map((year) => (
                  <option key={year} value={year}>{year}</option>
                ))}
              </select>
            </label>
          </div>

          <Button type="button" variant="secondary" onClick={handleApply}>
            Somar ao que está selecionado
          </Button>
        </div>
      ) : null}
    </div>
  );
}
