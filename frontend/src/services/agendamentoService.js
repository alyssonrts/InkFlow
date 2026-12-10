
import api from './api.js'

// Consultar as salas do estúdio.
export async function listarSalas() {
  const resposta = await api.get('/salas')
  return resposta.data.data
}

// Consultar os horários disponíveis para um projeto.
export async function consultarDisponibilidade(projetoId, salaId, data) {
  const resposta = await api.get('/agenda/disponibilidade', {
    params: { projetoId, salaId, data },
  })

  return resposta.data.data
}

// Consultar os dias disponíveis de um determinado mês.
export async function consultarDisponibilidadeMensal(projetoId, salaId, mes) {
  const resposta = await api.get('/agenda/disponibilidade-mensal', {
    params: { projetoId, salaId, mes },
  })

  return resposta.data.data
}

// Confirmar o agendamento de uma sessão.
export async function agendarSessao(dados) {
  const resposta = await api.post('/sessoes', dados)
  return resposta.data.data
}

// Listar as sessões do usuário autenticado.
export async function listarSessoes() {
  const resposta = await api.get('/sessoes')
  return resposta.data.data
}
