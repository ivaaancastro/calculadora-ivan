/** @vitest-environment jsdom */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, act } from '@testing-library/react';
import { InfoPopover } from '../../components/ui/InfoPopover.jsx';
import { Modal } from '../../components/ui/Modal.jsx';

const dialog = () => screen.queryByRole('dialog');
const trigger = (name = 'Más información') => screen.getByRole('button', { name });
const tapOutside = (el) => { fireEvent.pointerDown(el); fireEvent.pointerUp(el); };
const advance = (ms) => act(() => { vi.advanceTimersByTime(ms); });

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('ui/InfoPopover · botón «?»', () => {
  it('cerrado no pinta el panel y el botón tiene nombre y aria-expanded', () => {
    render(<InfoPopover content="Hola" label="Más información sobre Umbrales" />);
    const b = trigger('Más información sobre Umbrales');
    expect(b.tagName).toBe('BUTTON');
    expect(b.getAttribute('aria-expanded')).toBe('false');
    expect(b.hasAttribute('aria-controls')).toBe(false);
    expect(dialog()).toBeNull();
  });

  it('un clic abre el panel en body, con el foco dentro y enlazado al botón', () => {
    const { container } = render(<InfoPopover content="Hola" />);
    fireEvent.click(trigger());
    const d = dialog();
    expect(d.textContent).toContain('Hola');
    expect(container.contains(d)).toBe(false);
    expect(d.closest('[data-info-popover]').parentElement).toBe(document.body);
    expect(document.activeElement).toBe(d);
    expect(trigger().getAttribute('aria-expanded')).toBe('true');
    expect(trigger().getAttribute('aria-controls')).toBe(d.id);
    expect(d.getAttribute('aria-label')).toBe('Más información');
    // El texto se anuncia al recibir el foco.
    expect(document.getElementById(d.getAttribute('aria-describedby')).textContent).toBe('Hola');
  });

  it('con título, el panel toma su nombre de él', () => {
    render(<InfoPopover title="Carga (TSS)" content="Esfuerzo" />);
    fireEvent.click(trigger());
    expect(screen.getByRole('dialog', { name: 'Carga (TSS)' })).toBeTruthy();
  });

  it('otro clic cierra con salida animada y después desmonta', () => {
    vi.useFakeTimers();
    render(<InfoPopover content="Hola" />);
    fireEvent.click(trigger());
    fireEvent.click(trigger());
    const layer = document.querySelector('[data-info-popover]');
    expect(layer.getAttribute('data-state')).toBe('closed');
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
    advance(200);
    expect(document.querySelector('[data-info-popover]')).toBeNull();
  });

  it('Escape cierra y devuelve el foco al botón', () => {
    vi.useFakeTimers();
    render(<InfoPopover content="Hola" />);
    fireEvent.click(trigger());
    fireEvent.keyDown(document.activeElement, { key: 'Escape' });
    expect(document.activeElement).toBe(trigger());
    advance(200);
    expect(dialog()).toBeNull();
  });

  it('Tab cierra y deja el foco en el botón para que el navegador siga desde él', () => {
    render(<InfoPopover content="Hola" />);
    fireEvent.click(trigger());
    const notPrevented = fireEvent.keyDown(document.activeElement, { key: 'Tab' });
    expect(notPrevented).toBe(true);
    expect(document.activeElement).toBe(trigger());
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
  });

  it('Mayús+Tab cierra y se queda en el botón', () => {
    render(<InfoPopover content="Hola" />);
    fireEvent.click(trigger());
    const notPrevented = fireEvent.keyDown(document.activeElement, { key: 'Tab', shiftKey: true });
    expect(notPrevented).toBe(false);
    expect(document.activeElement).toBe(trigger());
  });

  it('tocar fuera cierra sin robar el foco; arrastrar para desplazar no cierra', () => {
    render(<div><InfoPopover content="Hola" /><p>fuera</p></div>);
    const open = () => trigger().getAttribute('aria-expanded');
    fireEvent.click(trigger());
    fireEvent.pointerDown(screen.getByText('fuera'), { clientX: 10, clientY: 10 });
    fireEvent.pointerUp(screen.getByText('fuera'), { clientX: 10, clientY: 90 });
    expect(open()).toBe('true');
    tapOutside(dialog());
    expect(open()).toBe('true');
    tapOutside(screen.getByText('fuera'));
    expect(open()).toBe('false');
    expect(document.activeElement).not.toBe(trigger());
  });

  it('el foco que sale a otro control lo cierra', () => {
    render(<div><InfoPopover content="Hola" /><button type="button">otro</button></div>);
    fireEvent.click(trigger());
    act(() => screen.getByRole('button', { name: 'otro' }).focus());
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
  });

  it('solo hay uno abierto a la vez', () => {
    render(<div><InfoPopover content="uno" label="Uno" /><InfoPopover content="dos" label="Dos" /></div>);
    fireEvent.click(trigger('Uno'));
    fireEvent.click(trigger('Dos'));
    expect(trigger('Uno').getAttribute('aria-expanded')).toBe('false');
    expect(trigger('Dos').getAttribute('aria-expanded')).toBe('true');
  });

  it('un clic o un toque dentro del panel no llegan a lo que lo rodea en React', () => {
    const onClick = vi.fn();
    const onTouchStart = vi.fn();
    const onKeyDown = vi.fn();
    render(
      <div onClick={onClick} onTouchStart={onTouchStart} onKeyDown={onKeyDown}>
        <InfoPopover content="Hola" />
      </div>,
    );
    fireEvent.click(trigger());
    onClick.mockClear();
    fireEvent.click(dialog());
    fireEvent.touchStart(dialog());
    fireEvent.keyDown(dialog(), { key: 'a' });
    expect(onClick).not.toHaveBeenCalled();
    expect(onTouchStart).not.toHaveBeenCalled();
    expect(onKeyDown).not.toHaveBeenCalled();
  });

  it('Escape dentro de un modal cierra solo el popover', () => {
    const onClose = vi.fn();
    render(
      <Modal open onClose={onClose} variant="confirm" labelledBy="t">
        <h2 id="t">Modal</h2>
        <InfoPopover content="Hola" />
      </Modal>,
    );
    fireEvent.click(trigger());
    fireEvent.keyDown(document.activeElement, { key: 'Escape' });
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.keyDown(document.activeElement, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('con ratón, pasar por encima abre a los 150 ms sin mover el foco; al salir se cierra', () => {
    vi.useFakeTimers();
    render(<InfoPopover content="Hola" />);
    fireEvent.pointerEnter(trigger(), { pointerType: 'mouse' });
    advance(140);
    expect(dialog()).toBeNull();
    advance(20);
    expect(dialog()).not.toBeNull();
    expect(document.activeElement).toBe(document.body);
    fireEvent.pointerLeave(trigger(), { pointerType: 'mouse' });
    fireEvent.pointerEnter(dialog(), { pointerType: 'mouse' });
    advance(300);
    expect(trigger().getAttribute('aria-expanded')).toBe('true');
    fireEvent.pointerLeave(dialog(), { pointerType: 'mouse' });
    advance(300);
    expect(dialog()).toBeNull();
  });

  it('un clic fija lo abierto por el ratón: salir ya no lo cierra', () => {
    vi.useFakeTimers();
    render(<InfoPopover content="Hola" />);
    fireEvent.pointerEnter(trigger(), { pointerType: 'mouse' });
    advance(160);
    fireEvent.click(trigger());
    fireEvent.pointerLeave(trigger(), { pointerType: 'mouse' });
    advance(400);
    expect(trigger().getAttribute('aria-expanded')).toBe('true');
    expect(document.activeElement).toBe(dialog());
  });

  it('un dedo no dispara el modo «pasar por encima»', () => {
    vi.useFakeTimers();
    render(<InfoPopover content="Hola" />);
    fireEvent.pointerEnter(trigger(), { pointerType: 'touch' });
    advance(400);
    expect(dialog()).toBeNull();
  });
});

describe('ui/InfoPopover · alrededor de un dato', () => {
  const data = (
    <InfoPopover title="Carga (TSS)" content="Esfuerzo" label="Carga: 45 TSS. Más información">
      <span>45 TSS</span>
    </InfoPopover>
  );

  it('todo el hijo es el disparador, sin icono, con zona de 44 px', () => {
    render(data);
    const t = trigger('Carga: 45 TSS. Más información');
    expect(t.textContent).toBe('45 TSS');
    expect(t.getAttribute('tabindex')).toBe('0');
    expect(t.querySelector('svg')).toBeNull();
    expect(t.className).toContain('min-h-[44px]');
  });

  it.each(['Enter', ' '])('se abre con la tecla «%s»', (key) => {
    render(data);
    fireEvent.keyDown(trigger('Carga: 45 TSS. Más información'), { key });
    expect(dialog()).not.toBeNull();
  });

  it('pasar el ratón por encima no abre', () => {
    vi.useFakeTimers();
    render(data);
    fireEvent.pointerEnter(trigger('Carga: 45 TSS. Más información'), { pointerType: 'mouse' });
    advance(400);
    expect(dialog()).toBeNull();
  });
});
