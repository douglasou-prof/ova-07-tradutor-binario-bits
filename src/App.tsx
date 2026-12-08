import { useState } from 'react'
import {
  ArrowRight,
  Binary,
  Check,
  CircleCheck,
  Hash,
  Info,
  Lightbulb,
  RotateCcw,
  Sparkles,
  Trophy,
  Type,
  Zap,
} from 'lucide-react'
import { Layout } from './components/Layout'
import {
  Card,
  Feedback,
  GhostButton,
  Hint,
  PrimaryButton,
  Progress,
  RestartButton,
  ScorePill,
  SectionTitle,
  StatBox,
} from './components/ui'
import { ovaConfig } from './ova.config'

const WEIGHTS = [128, 64, 32, 16, 8, 4, 2, 1]

type Message = { status: 'correct' | 'wrong' | 'info'; title?: string; text: string }

type Challenge = {
  tipo: 'decimal' | 'hex' | 'ascii'
  titulo: string
  alvo: number
  pista: string
  explicacao: string
}

const CHALLENGES: Challenge[] = [
  {
    tipo: 'decimal',
    titulo: 'Monte o número 5',
    alvo: 5,
    pista: 'Comece pelo maior peso que cabe em 5.',
    explicacao: '5 = 4 + 1, então os bits 4 e 1 ficam ligados: 00000101.',
  },
  {
    tipo: 'decimal',
    titulo: 'Monte o número 65',
    alvo: 65,
    pista: 'O número 65 é o código da letra A na tabela ASCII.',
    explicacao: '65 = 64 + 1, então o byte é 01000001 — o código ASCII da letra A.',
  },
  {
    tipo: 'hex',
    titulo: 'Monte o valor hexadecimal 0x2A',
    alvo: 42,
    pista: 'Cada dígito hexadecimal vale 16 no primeiro algarismo: 2 × 16 + A (10).',
    explicacao: '0x2A = 2 × 16 + 10 = 42, que em binário é 00101010 (o código do caractere *).',
  },
  {
    tipo: 'ascii',
    titulo: 'Monte a letra z minúscula',
    alvo: 122,
    pista: 'Na tabela ASCII, letras minúsculas ficam depois das maiúsculas (a = 97).',
    explicacao: 'A letra z vale 122 = 64 + 32 + 16 + 8 + 2, ou seja, 01111010.',
  },
  {
    tipo: 'decimal',
    titulo: 'Monte o número 200',
    alvo: 200,
    pista: '200 é maior que 128: o bit 128 com certeza participa.',
    explicacao: '200 = 128 + 64 + 8, então o byte é 11001000.',
  },
]

function toBinary(bits: boolean[]): string {
  return bits.map((bit) => (bit ? '1' : '0')).join('')
}

function valueOf(bits: boolean[]): number {
  return bits.reduce((total, bit, index) => (bit ? total + WEIGHTS[index] : total), 0)
}

function isPrintable(value: number): boolean {
  return value >= 32 && value !== 127
}

function charOf(value: number): string {
  if (value === 32) return 'espaço'
  if (!isPrintable(value)) return '—'
  return String.fromCharCode(value)
}

function describeChar(value: number): string {
  if (value === 32) return 'espaço — aparece como um vazio entre palavras'
  if (value < 32) return 'caractere de controle — sem caractere imprimível'
  if (value === 127) return 'DEL — sem caractere imprimível'
  if (value > 127) return 'ASCII estendido — fora da tabela padrão (0 a 127)'
  const char = String.fromCharCode(value)
  if (/[A-Z]/.test(char)) return `letra maiúscula ${char}`
  if (/[a-z]/.test(char)) return `letra minúscula ${char}`
  if (/[0-9]/.test(char)) return `dígito ${char}`
  return `símbolo ${char}`
}

function targetLabel(challenge: Challenge): string {
  if (challenge.tipo === 'hex') return `0x${challenge.alvo.toString(16).toUpperCase()}`
  if (challenge.tipo === 'ascii') return `${String.fromCharCode(challenge.alvo)} = ${challenge.alvo}`
  return String(challenge.alvo)
}

function BitSwitch({
  weight,
  on,
  onToggle,
}: {
  weight: number
  on: boolean
  onToggle: () => void
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={`Bit ${weight}: ${on ? 'ligado (1)' : 'desligado (0)'}`}
      onClick={onToggle}
      className={`flex flex-col items-center gap-1.5 rounded-xl border-2 px-1 py-2 transition hover:-translate-y-0.5 hover:shadow ${
        on ? 'border-brand-500 bg-brand-50' : 'border-slate-200 bg-white'
      }`}
    >
      <span className={`text-[11px] font-black ${on ? 'text-brand-700' : 'text-slate-500'}`} aria-hidden="true">
        {weight}
      </span>
      <span
        className={`relative h-10 w-6 rounded-full transition-colors ${on ? 'bg-brand-600' : 'bg-slate-300'}`}
        aria-hidden="true"
      >
        <span
          className={`absolute left-1/2 h-4 w-4 -translate-x-1/2 rounded-full bg-white shadow transition-all ${
            on ? 'top-1' : 'top-5'
          }`}
        />
      </span>
      <span
        className={`font-mono text-base font-black ${on ? 'text-brand-700' : 'text-slate-400'}`}
        aria-hidden="true"
      >
        {on ? '1' : '0'}
      </span>
    </button>
  )
}

export default function App() {
  const [bits, setBits] = useState<boolean[]>(() => new Array<boolean>(8).fill(false))
  const [round, setRound] = useState(0)
  const [solved, setSolved] = useState<number[]>([])
  const [score, setScore] = useState(0)
  const [message, setMessage] = useState<Message | null>(null)
  const [showHint, setShowHint] = useState(false)

  const value = valueOf(bits)
  const binary = toBinary(bits)
  const hex = value.toString(16).toUpperCase().padStart(2, '0')
  const activeWeights = bits.reduce<number[]>((list, bit, index) => (bit ? [...list, WEIGHTS[index]] : list), [])

  const challenge = CHALLENGES[round]
  const solvedCurrent = solved.includes(round)
  const finished = solved.length === CHALLENGES.length
  const largestFitting = WEIGHTS.find((weight) => weight <= challenge.alvo) ?? 1

  const toggleBit = (index: number) => {
    setBits((current) => current.map((bit, position) => (position === index ? !bit : bit)))
    setMessage((current) => (current && current.status === 'wrong' ? null : current))
  }

  const zeroBits = () => {
    setBits(new Array<boolean>(8).fill(false))
    setMessage((current) => (current && current.status === 'wrong' ? null : current))
  }

  const check = () => {
    if (solvedCurrent) return
    if (value === challenge.alvo) {
      setSolved((current) => (current.includes(round) ? current : [...current, round]))
      setScore((current) => current + 20)
      setMessage({
        status: 'correct',
        title: `Acertou! +20 pontos · ${challenge.alvo} em binário`,
        text: `${challenge.explicacao} Seu painel mostra ${binary} = ${value} = 0x${hex}.`,
      })
      return
    }

    const difference = Math.abs(value - challenge.alvo)
    const direction =
      value < challenge.alvo
        ? `Faltam ${difference}. Procure um bit desligado cujo peso caiba nessa diferença.`
        : `Passou ${difference} do alvo. Desligue um bit que esteja somando mais do que o necessário.`
    setMessage({
      status: 'wrong',
      title: 'Ainda não é esse valor',
      text: `Seu painel mostra ${value} (${binary}) e o alvo é ${challenge.alvo}. ${direction} Use o botão "Mostrar dica" para rever os pesos.`,
    })
  }

  const nextRound = () => {
    setRound((current) => Math.min(current + 1, CHALLENGES.length - 1))
    setBits(new Array<boolean>(8).fill(false))
    setMessage(null)
    setShowHint(false)
  }

  const restart = () => {
    setBits(new Array<boolean>(8).fill(false))
    setRound(0)
    setSolved([])
    setScore(0)
    setMessage(null)
    setShowHint(false)
  }

  return (
    <Layout>
      <div className="mb-5 grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
        <div>
          <span className="chip bg-brand-100 text-brand-700">Sistemas digitais · Base binária</span>
          <h2 className="mt-2 text-2xl font-black text-slate-900 sm:text-3xl">{ovaConfig.tituloCurto}</h2>
          <p className="mt-1 max-w-2xl text-sm text-slate-600">{ovaConfig.subtitulo}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ScorePill score={score} total={100} />
          <span className="chip bg-slate-100 text-slate-700">
            <Trophy size={13} aria-hidden="true" /> Desafios: {solved.length}/5
          </span>
          <RestartButton onClick={restart} />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.25fr_1fr]">
        <Card className="order-1">
          <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
            <SectionTitle
              icon={<Binary size={18} />}
              title="Painel de bits"
              hint="Cada interruptor liga um peso. O byte é a soma dos pesos ligados."
            />
            <GhostButton onClick={zeroBits} className="px-3 py-1.5 text-xs">
              <RotateCcw size={14} aria-hidden="true" /> Zerar bits
            </GhostButton>
          </div>

          <div className="grid grid-cols-4 gap-2 sm:grid-cols-8" role="group" aria-label="Interruptores dos oito bits">
            {WEIGHTS.map((weight, index) => (
              <BitSwitch key={weight} weight={weight} on={bits[index]} onToggle={() => toggleBit(index)} />
            ))}
          </div>

          <div className="mt-4 rounded-2xl bg-slate-900 p-3" aria-live="polite">
            <div className="flex flex-wrap items-center justify-between gap-1">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">Binário · 8 bits</p>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">
                {activeWeights.length ? `${activeWeights.length} bit(s) ligado(s)` : 'nenhum bit ligado'}
              </p>
            </div>
            <div className="mt-1 grid grid-cols-8 gap-1">
              {bits.map((bit, index) => (
                <div
                  key={WEIGHTS[index]}
                  className={`rounded-lg py-1.5 text-center font-mono text-xl font-black transition-colors ${
                    bit ? 'bg-brand-500/25 text-brand-200' : 'bg-white/5 text-slate-500'
                  }`}
                  aria-hidden="true"
                >
                  {bit ? '1' : '0'}
                </div>
              ))}
            </div>
            <p className="mt-2 font-mono text-xs font-semibold text-slate-400">
              {activeWeights.length > 0 ? `${activeWeights.join(' + ')} = ${value}` : '0 + 0 + ... = 0'}
            </p>
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2">
            <StatBox label="Decimal" value={value} tone="good" />
            <StatBox label="Hexadecimal" value={<span className="font-mono">0x{hex}</span>} />
            <StatBox
              label="Caractere ASCII"
              value={
                <span className={isPrintable(value) && value !== 32 ? 'font-mono' : 'text-base'}>
                  {charOf(value)}
                </span>
              }
              tone="warn"
            />
          </div>

          <div className="mt-3 flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
            <div className="grid h-14 w-14 shrink-0 place-items-center rounded-lg bg-slate-900 font-mono text-2xl font-black text-white">
              {isPrintable(value) && value !== 32 ? String.fromCharCode(value) : '—'}
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                ASCII {value} · <span className="normal-case">0x{hex}</span> · {binary}
              </p>
              <p className="text-sm font-extrabold text-slate-800">{describeChar(value)}</p>
              <p className="mt-0.5 text-[11px] font-semibold text-slate-500">
                A tabela ASCII padrão vai de 0 a 127. De 0 a 31 e o 127 são códigos de controle.
              </p>
            </div>
          </div>

          <div className="mt-3">
            <Hint>
              O bit mais à esquerda vale 128 e o mais à direita vale 1. Cada posição vale o dobro da posição à
              direita — por isso os pesos são 128, 64, 32, 16, 8, 4, 2 e 1.
            </Hint>
          </div>
        </Card>

        <Card className="order-2 border-brand-200 bg-gradient-to-br from-white to-brand-50/60">
          <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
            <SectionTitle
              icon={<Zap size={18} />}
              title="Modo desafio"
              hint="Monte o valor pedido ligando e desligando os bits."
            />
            <span className="chip bg-brand-100 text-brand-700">Rodada {round + 1} de 5</span>
          </div>

          <div className="rounded-2xl border-2 border-brand-200 bg-white p-3">
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-brand-600">
              {challenge.tipo === 'decimal' ? 'Valor decimal' : challenge.tipo === 'hex' ? 'Valor hexadecimal' : 'Código ASCII'}
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <span className="rounded-lg bg-slate-900 px-3 py-1 font-mono text-2xl font-black text-white">
                {targetLabel(challenge)}
              </span>
              <span className="text-xs font-semibold text-slate-600">{challenge.pista}</span>
            </div>
            <p className="mt-2 text-lg font-black text-slate-900">{challenge.titulo}</p>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            <PrimaryButton onClick={check} disabled={solvedCurrent}>
              <Check size={16} aria-hidden="true" /> {solvedCurrent ? 'Desafio concluído' : 'Conferir resposta'}
            </PrimaryButton>
            <GhostButton
              onClick={() => setShowHint((current) => !current)}
              aria-expanded={showHint}
              aria-controls="painel-dica"
            >
              <Lightbulb size={16} aria-hidden="true" /> {showHint ? 'Ocultar dica' : 'Mostrar dica'}
            </GhostButton>
          </div>

          {showHint ? (
            <div id="painel-dica" className="mt-3 animate-pop rounded-xl border border-amber-200 bg-amber-50 p-3">
              <p className="text-xs font-extrabold text-amber-900">Pesos dos bits</p>
              <div className="mt-2 grid grid-cols-8 gap-1 text-center">
                {WEIGHTS.map((weight) => (
                  <div
                    key={weight}
                    className={`rounded-md py-1 font-mono text-[11px] font-black ${
                      weight <= challenge.alvo ? 'bg-white text-amber-800' : 'bg-amber-100 text-amber-500'
                    }`}
                  >
                    {weight}
                  </div>
                ))}
              </div>
              <p className="mt-2 text-xs leading-relaxed text-amber-900">
                Comece pelo maior peso que cabe em <strong>{challenge.alvo}</strong>: ele é{' '}
                <strong>{largestFitting}</strong>. Ligue esse bit, subtraia esse peso e repita com o que sobrou até
                chegar a zero.
              </p>
            </div>
          ) : null}

          {message ? (
            <div className="mt-3">
              <Feedback status={message.status} title={message.title}>
                {message.text}
              </Feedback>
            </div>
          ) : (
            <div className="mt-3">
              <Hint>
                Seu valor atual é <strong>{value}</strong>. Ajuste os bits e clique em “Conferir resposta”.
              </Hint>
            </div>
          )}

          {solvedCurrent && !finished ? (
            <div className="mt-3">
              <PrimaryButton onClick={nextRound} className="w-full">
                Próximo desafio <ArrowRight size={16} aria-hidden="true" />
              </PrimaryButton>
            </div>
          ) : null}

          {finished ? (
            <div className="mt-3 animate-pop rounded-2xl border-2 border-emerald-200 bg-emerald-50 p-3">
              <p className="flex items-center gap-2 text-base font-black text-emerald-900">
                <Trophy size={18} aria-hidden="true" /> Trilha completa! {score} de 100 pontos
              </p>
              <p className="mt-1 text-xs leading-relaxed text-emerald-900">
                Você converteu números, hexadecimal e caracteres ASCII usando apenas 8 bits. Repita o desafio para
                tentar com menos erros.
              </p>
              <div className="mt-2">
                <RestartButton onClick={restart} />
              </div>
            </div>
          ) : null}

          <div className="mt-4">
            <Progress value={solved.length} max={5} label="Desafios concluídos" />
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-900 px-3 py-2 font-mono text-[11px] font-bold text-slate-300">
            <span className="text-brand-200">{binary}</span>
            <span>dec {value}</span>
            <span>hex 0x{hex}</span>
            <span>ascii {charOf(value)}</span>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            {CHALLENGES.map((item, index) => (
              <span
                key={item.titulo}
                className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold ${
                  solved.includes(index)
                    ? 'bg-emerald-100 text-emerald-800'
                    : index === round
                      ? 'bg-brand-600 text-white'
                      : 'bg-slate-100 text-slate-500'
                }`}
              >
                {solved.includes(index) ? <CircleCheck size={12} aria-hidden="true" /> : null}
                Rodada {index + 1}
              </span>
            ))}
          </div>
        </Card>

        <Card className="order-3 lg:col-start-1 lg:row-start-2">
          <SectionTitle
            icon={<Hash size={18} />}
            title="Como o byte funciona"
            hint="Valor posicional: cada bit vale o dobro do bit à direita."
          />

          <div className="grid grid-cols-8 gap-1 text-center">
            {WEIGHTS.map((weight, index) => (
              <div key={weight} className="rounded-lg border border-slate-200 bg-slate-50 py-1">
                <p className="font-mono text-[10px] font-bold text-slate-500">2{superscript(7 - index)}</p>
                <p className="font-mono text-sm font-black text-slate-800">{weight}</p>
              </div>
            ))}
          </div>

          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <div className="rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-600">
              <p className="font-extrabold text-slate-800">Somar pesos</p>
              <p className="mt-1">
                Para descobrir o valor de um byte, some apenas os pesos dos bits que estão em <strong>1</strong>.
                Bits em <strong>0</strong> não entram na conta.
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-600">
              <p className="font-extrabold text-slate-800">Exemplo</p>
              <p className="mt-1 font-mono text-[11px] text-slate-700">01000001 = 64 + 1 = 65</p>
              <p className="mt-1">
                65 é o código ASCII da letra <strong>A</strong>. Um byte com 8 bits representa 256 combinações (0 a
                255).
              </p>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600">
            <Info size={14} aria-hidden="true" />
            <span>
              O hexadecimal é um atalho para o binário: cada dígito hex representa 4 bits. Por isso 0x{hex} cabe em{' '}
              {binary}.
            </span>
          </div>
        </Card>

        <Card className="order-4 lg:col-start-2 lg:row-start-2">
          <SectionTitle
            icon={<Type size={18} />}
            title="Tabela ASCII rápida"
            hint="Códigos que aparecem nos desafios e no dia a dia."
          />

          <div className="grid grid-cols-2 gap-2 text-xs">
            {[
              { char: 'espaço', code: 32 },
              { char: '0', code: 48 },
              { char: '*', code: 42 },
              { char: 'A', code: 65 },
              { char: 'a', code: 97 },
              { char: 'z', code: 122 },
            ].map((item) => (
              <div
                key={item.char}
                className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5"
              >
                <span className="grid h-7 w-7 place-items-center rounded bg-slate-900 font-mono text-sm font-black text-white">
                  {item.code === 32 ? '␣' : item.char}
                </span>
                <span className="font-mono text-[11px] font-bold text-slate-700">
                  {item.code} · 0x{item.code.toString(16).toUpperCase()}
                </span>
              </div>
            ))}
          </div>

          <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
            O símbolo ␣ representa o espaço, que não aparece na tela. Os códigos das letras maiúsculas (A = 65) e
            minúsculas (a = 97) são diferentes: o computador trata “A” e “a” como caracteres distintos.
          </p>

          <div className="mt-3">
            <Hint>
              Nas provas, lembre-se: para converter decimal em binário, vá subtraindo o maior peso possível. Para o
              caminho contrário, some os pesos dos bits ligados.
            </Hint>
          </div>

          <div className="mt-3 flex items-center gap-2 rounded-xl bg-brand-50 px-3 py-2 text-xs font-bold text-brand-800">
            <Sparkles size={14} aria-hidden="true" /> Dica de estudo: treine 65 (A), 97 (a) e 32 (espaço) sem olhar a
            tabela.
          </div>
        </Card>
      </div>
    </Layout>
  )
}

function superscript(value: number): string {
  const digits: Record<string, string> = {
    '0': '⁰',
    '1': '¹',
    '2': '²',
    '3': '³',
    '4': '⁴',
    '5': '⁵',
    '6': '⁶',
    '7': '⁷',
  }
  return digits[String(value)] ?? String(value)
}
