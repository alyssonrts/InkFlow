import api from './api.js'

// Consultar as salas do estúdio.
export async function listarSalas() {
  const resposta = await api.get('/salas')
  return resposta.data.data
}

// Consultar os horários disponíveis para um projeto.
export async function consultarDisponibilidade(
  projetoId,
  salaId,
  data,
  retoque = false
) {
  const resposta = await api.get('/agenda/disponibilidade', {
    params: { projetoId, salaId, data, retoque },
  })

  return resposta.data.data
}

// Consultar os dias disponíveis de um determinado mês.
export async function consultarDisponibilidadeMensal(
  projetoId,
  salaId,
  mes,
  retoque = false
) {
  const resposta = await api.get('/agenda/disponibilidade-mensal', {
    params: { projetoId, salaId, mes, retoque },
  })

  return resposta.data.data
}

// Confirmar o agendamento de uma sessão ou retoque.
export async function agendarSessao(dados) {
  const resposta = await api.post('/sessoes', {
    ...dados,
    retoque: dados.retoque ?? false,
  })

  return resposta.data.data
}

// Listar as sessões do usuário autenticado.
export async function listarSessoes() {
  const resposta = await api.get('/sessoes')
  return resposta.data.data
}

// Encerrar uma sessão e registrar os materiais utilizados.
export async function encerrarSessao(sessaoId, dados) {
  const resposta = await api.post(
    `/sessoes/${sessaoId}/encerrar`,
    dados
  )

  return resposta.data.data
}