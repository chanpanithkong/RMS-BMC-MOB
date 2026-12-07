import { useState } from 'react';
import { Delete, KeyRound, X } from 'lucide-react';
import { WaiterStaff } from '../types/pos';

interface WaiterPinModalProps {
  isOpen: boolean;
  staff: WaiterStaff[];
  activeWaiter: WaiterStaff;
  onSelectWaiter: (waiter: WaiterStaff) => void;
  onClose: () => void;
}

export function WaiterPinModal({
  isOpen,
  staff,
  activeWaiter,
  onSelectWaiter,
  onClose,
}: WaiterPinModalProps) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleDigit = (digit: string) => {
    if (pin.length >= 4) return;
    const nextPin = pin + digit;
    setPin(nextPin);
    setError('');

    if (nextPin.length === 4) {
      const match = staff.find((s) => s.pin === nextPin);
      if (match) {
        onSelectWaiter(match);
        setPin('');
        setError('');
        onClose();
      } else {
        setError('PIN not recognized. Use a shift staff PIN listed on the left.');
        setTimeout(() => setPin(''), 350);
      }
    }
  };

  const handleBackspace = () => {
    setPin((prev) => prev.slice(0, -1));
    setError('');
  };

  const handleClear = () => {
    setPin('');
    setError('');
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-zinc-950/50 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pin-modal-title"
    >
      <div className="bg-white border border-zinc-200 rounded-xl w-full max-w-2xl overflow-hidden shadow-xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-200">
          <div className="flex items-center gap-2.5">
            <KeyRound className="w-5 h-5 text-emerald-800" />
            <h2
              id="pin-modal-title"
              className="text-lg font-semibold text-zinc-900"
            >
              Switch Waiter Session
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close waiter switch dialog"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-zinc-200">
          <div className="p-6 flex flex-col justify-between bg-[#FAFAF8]">
            <div>
              <p className="text-xs font-medium text-zinc-500 mb-3">
                On-Shift Waitstaff
              </p>
              <div className="divide-y divide-zinc-200 border-t border-b border-zinc-200">
                {staff.map((member) => {
                  const isCurrent = member.id === activeWaiter.id;
                  return (
                    <button
                      key={member.id}
                      type="button"
                      onClick={() => {
                        onSelectWaiter(member);
                        setPin('');
                        setError('');
                        onClose();
                      }}
                      className={`w-full text-left py-3.5 px-2 flex items-center justify-between transition-colors hover:bg-zinc-100/80 ${
                        isCurrent ? 'bg-emerald-50/70' : ''
                      }`}
                    >
                      <div>
                        <p className="text-sm font-semibold text-zinc-900">
                          {member.name}
                        </p>
                        <p className="text-xs text-zinc-500 mt-0.5">
                          {member.role} · {member.section}
                        </p>
                      </div>
                      <span className="font-mono text-xs text-zinc-500 tabular-nums">
                        PIN {member.pin}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <p className="text-xs text-zinc-500 mt-6 leading-relaxed">
              Enter a 4-digit staff PIN on the tablet keypad or tap a shift
              member directly to switch active waiter attribution on fired
              kitchen tickets.
            </p>
          </div>

          <div className="p-6">
            <div className="mb-5">
              <p className="text-xs font-medium text-zinc-500 text-center mb-3">
                Enter 4-Digit Tablet PIN
              </p>
              <div className="flex items-center justify-center gap-3">
                {[0, 1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className={`w-12 h-12 rounded-lg border flex items-center justify-center font-mono text-lg font-semibold ${
                      pin.length > idx
                        ? 'border-emerald-800 bg-emerald-900 text-white'
                        : 'border-zinc-300 bg-zinc-50 text-zinc-400'
                    }`}
                  >
                    {pin.length > idx ? '•' : ''}
                  </div>
                ))}
              </div>
              {error && (
                <p className="text-xs text-red-700 text-center mt-2.5">
                  {error}
                </p>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                <button
                  key={digit}
                  type="button"
                  onClick={() => handleDigit(digit)}
                  className="min-h-[52px] rounded-lg border border-zinc-200 bg-white hover:bg-zinc-100 active:scale-[0.98] font-mono text-lg font-medium text-zinc-900 transition-all tabular-nums"
                >
                  {digit}
                </button>
              ))}
              <button
                type="button"
                onClick={handleClear}
                className="min-h-[52px] rounded-lg border border-zinc-200 bg-zinc-50 hover:bg-zinc-100 text-xs font-medium text-zinc-700 transition-colors"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={() => handleDigit('0')}
                className="min-h-[52px] rounded-lg border border-zinc-200 bg-white hover:bg-zinc-100 active:scale-[0.98] font-mono text-lg font-medium text-zinc-900 transition-all tabular-nums"
              >
                0
              </button>
              <button
                type="button"
                onClick={handleBackspace}
                aria-label="Backspace"
                className="min-h-[52px] rounded-lg border border-zinc-200 bg-zinc-50 hover:bg-zinc-100 flex items-center justify-center text-zinc-700 transition-colors"
              >
                <Delete className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
