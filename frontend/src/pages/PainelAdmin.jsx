import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import { useAuth } from '../contexts/AuthContext.jsx'
import { listarMateriais, listarLotes } from '../services/estoqueService.js'
import { mensagemDeErro } from '../services/api.js'

export default function PainelAdmin() {
  const { usuario } = useAuth()

  const [materiais, setMateriais] = useState([])
  const [lotes, setLotes] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')

  useEffect(() => {
    let ativo = true

    Promise.all([
      listarMateriais(),
      listarLotes(),
    ])
      .then(([m, l]) => {
        if (!ativo) return
        setMateriais(m)
        setLotes(l)
      })
      .catch(e => {
        if (ativo) setErro(mensagemDeErro(e))
      })
      .finally(() => {
        if (ativo) setCarregando(false)
      })

    return () => {
      ativo = false
    }
  }, [])

  const criticos = materiais.filter(m => m.estoqueBaixo)
  const disponiveis = lotes.filter(l => l.disponivel)
  const vencidos = lotes.filter(l => l.vencido)

  return (
    <div className="space-y-6">

      <div>
        <h1 className="text-3xl font-bold">
          Painel gerencial
        </h1>

        <p className="mt-1 text-neutral-400">
          Olá, {usuario.nome}. Acompanhe a gestão do estúdio.
        </p>
      </div>

      {erro && (
        <div className="rounded-md border border-red-800 bg-red-950/40 p-3 text-red-300">
          {erro}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

        {[
          ['Materiais cadastrados', materiais.length],
          ['Lotes disponíveis', disponiveis.length],
          ['Estoque crítico', criticos.length],
          ['Lotes vencidos', vencidos.length],
        ].map(([titulo, valor], indice) => (
          <div
            key={titulo}
            className="rounded-lg border border-neutral-800 bg-neutral-900 p-4"
          >
            <p className="text-sm text-neutral-400">
              {titulo}
            </p>

            <p className={`mt-2 text-3xl font-bold ${
              indice >= 2 && valor > 0
                ? 'text-red-400'
                : 'text-neutral-100'
            }`}>
              {carregando ? '...' : erro ? '—' : valor}
            </p>
          </div>
        ))}

      </div>

      <section className="rounded-lg border border-neutral-800 bg-neutral-900">

        <div className="flex items-center justify-between border-b border-neutral-800 p-4">

          <h2 className="text-lg font-bold">
            Estoque crítico
          </h2>

          <Link
            to="/admin/materiais-e-lotes"
            className="text-sm text-orange-400 hover:underline"
          >
            Gerenciar estoque
          </Link>

        </div>

        {carregando ? (
          <p className="p-5 text-neutral-400">
            Carregando estoque...
          </p>
        ) : erro ? (
          <p className="p-5 text-neutral-400">
            Não foi possível consultar o estoque.
          </p>
        ) : criticos.length === 0 ? (
          <p className="p-5 text-green-400">
            Nenhum material com estoque crítico.
          </p>
        ) : (
          <div className="overflow-x-auto">

            <table className="w-full text-left text-sm">

              <thead className="text-neutral-400">
                <tr>
                  <th className="p-3">Material</th>
                  <th className="p-3">Disponível</th>
                  <th className="p-3">Mínimo</th>
                  <th className="p-3">Situação</th>
                </tr>
              </thead>

              <tbody>
                {criticos.map(m => (
                  <tr
                    key={m.id}
                    className="border-t border-neutral-800"
                  >
                    <td className="p-3">{m.nome}</td>

                    <td className="p-3">
                      {m.estoqueDisponivel} {m.unidade}
                    </td>

                    <td className="p-3">
                      {m.estoqueMinimo} {m.unidade}
                    </td>

                    <td className="p-3 font-semibold text-red-400">
                      Estoque baixo
                    </td>
                  </tr>
                ))}
              </tbody>

            </table>

          </div>
        )}

      </section>

      <div className="grid gap-4 sm:grid-cols-2">

        <Link
          to="/admin/tatuadores"
          className="rounded-lg border border-neutral-800 bg-neutral-900 p-5 hover:border-orange-500"
        >
          <h2 className="font-semibold text-orange-400">
            Cadastro de tatuadores
          </h2>

          <p className="mt-1 text-sm text-neutral-400">
            Gerencie os profissionais e suas salas exclusivas.
          </p>
        </Link>

        <Link
          to="/admin/materiais-e-lotes"
          className="rounded-lg border border-neutral-800 bg-neutral-900 p-5 hover:border-orange-500"
        >
          <h2 className="font-semibold text-orange-400">
            Materiais e lotes
          </h2>

          <p className="mt-1 text-sm text-neutral-400">
            Cadastre materiais e acompanhe o estoque disponível.
          </p>
        </Link>

      </div>

    </div>
  )
}