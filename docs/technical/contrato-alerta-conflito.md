# Contrato da Regra de Alerta de Conflito (MVP)

## Objetivo
Definir o contrato funcional/técnico da validação que gera **avisos não bloqueantes** quando uma atividade é atribuída a uma pessoa com folga/férias conflitante ou próxima.

## Princípios
- O alerta é **informativo** (não bloqueia salvar).
- A validação roda no servidor (fonte de verdade) e pode ser espelhada no cliente para UX.
- A validação deve ser determinística e coberta por testes.

## Entradas

### Avaliação de atribuição (create/update de atividade)
```json
{
  "assigneeMemberId": "uuid",
  "activityStartDate": "2026-12-10",
  "activityEndDate": "2026-12-20",
  "activityId": "uuid-opcional"
}
```

**Campos**
- `assigneeMemberId` (obrigatório): pessoa responsável.
- `activityStartDate` (obrigatório, `YYYY-MM-DD`).
- `activityEndDate` (obrigatório, `YYYY-MM-DD`).
- `activityId` (opcional): usado em edição (não afeta conflitos com indisponibilidades, mas manter no contrato para evolução).

### Configuração usada
- `availability_risk_days` (`N`, inteiro `>= 0`, padrão `3`)

## Pré-condições
- `activityStartDate <= activityEndDate` (senão erro de validação).
- Responsável existente.
- `availability_risk_days` válido (inteiro >= 0).

## Regras

### R1 — Conflito direto (sobreposição)
Existe conflito direto quando a atividade e a indisponibilidade se sobrepõem em ao menos 1 dia:

`activityStartDate <= unavailabilityEndDate` **E** `activityEndDate >= unavailabilityStartDate`

Tipo: `DIRECT_CONFLICT`

### R2 — Risco próximo (fim da atividade perto do início da indisponibilidade)
Existe risco próximo quando a atividade termina antes da indisponibilidade começar, mas dentro do limite `N`:

`gapDays = days(unavailabilityStartDate - activityEndDate)`
`0 <= gapDays <= N`

Tipo: `NEAR_END_RISK`

**Observações**
- `gapDays = 0` significa que a atividade termina no mesmo dia em que a indisponibilidade começa (considerar risco).
- Se houver sobreposição (R1), não classificar como R2 para o mesmo registro (R1 já é mais forte).
- Avaliar todos os registros de indisponibilidade da pessoa (`DAY_OFF` e `VACATION`).

## Saída (contrato)

```json
{
  "hasWarnings": true,
  "riskDays": 3,
  "warnings": [
    {
      "type": "DIRECT_CONFLICT",
      "severity": "warning",
      "message": "A atividade conflita com férias da pessoa.",
      "assigneeMemberId": "uuid",
      "assigneeName": "Maria Silva",
      "unavailabilityId": "uuid",
      "unavailabilityType": "VACATION",
      "unavailabilityStartDate": "2026-12-18",
      "unavailabilityEndDate": "2026-12-22",
      "activityStartDate": "2026-12-10",
      "activityEndDate": "2026-12-20",
      "gapDays": null
    },
    {
      "type": "NEAR_END_RISK",
      "severity": "warning",
      "message": "A atividade termina 2 dia(s) antes do início de uma folga.",
      "assigneeMemberId": "uuid",
      "assigneeName": "Maria Silva",
      "unavailabilityId": "uuid",
      "unavailabilityType": "DAY_OFF",
      "unavailabilityStartDate": "2026-12-23",
      "unavailabilityEndDate": "2026-12-23",
      "activityStartDate": "2026-12-10",
      "activityEndDate": "2026-12-21",
      "gapDays": 2
    }
  ]
}
```

## Comportamento no fluxo de UI (MVP)
1. Usuário preenche atividade e seleciona responsável/datas.
2. Frontend consulta validação (ou recebe no submit) e exibe avisos.
3. Usuário pode:
   - ajustar datas/responsável; ou
   - **confirmar e salvar mesmo assim**.
4. Backend pode recalcular na persistência e registrar/retornar avisos, mas **não deve bloquear** por R1/R2.

## Erros (diferentes de aviso)
Erros bloqueantes (validação de dados), não alerta de conflito:
- datas inválidas (`start > end`)
- responsável inexistente
- campos obrigatórios ausentes
- configuração `availability_risk_days` inválida

## Casos de teste mínimos (obrigatórios na implementação)
1. **Sem conflito**: atividade termina muito antes da indisponibilidade (`gapDays > N`) -> sem avisos.
2. **Conflito direto**: sobreposição parcial -> `DIRECT_CONFLICT`.
3. **Conflito direto**: atividade contém totalmente a indisponibilidade -> `DIRECT_CONFLICT`.
4. **Risco próximo**: `gapDays == N` -> `NEAR_END_RISK`.
5. **Risco próximo**: `gapDays == 0` -> `NEAR_END_RISK`.
6. **Limite**: `gapDays == N + 1` -> sem aviso.
7. **Múltiplos registros**: retorna todos os avisos relevantes.
8. **Tipo folga e férias**: ambos avaliados.
9. **Configuração alterada**: mudar `N` altera resultado.
10. **Datas inválidas**: retorna erro de validação (não aviso).

## Pseudo-contrato de serviço (implementação futura)
```ts
type AvailabilityWarningType = 'DIRECT_CONFLICT' | 'NEAR_END_RISK';

interface EvaluateAvailabilityConflictsInput {
  assigneeMemberId: string;
  activityStartDate: string; // YYYY-MM-DD
  activityEndDate: string;   // YYYY-MM-DD
  activityId?: string;
}

interface AvailabilityWarning {
  type: AvailabilityWarningType;
  severity: 'warning';
  message: string;
  assigneeMemberId: string;
  assigneeName: string;
  unavailabilityId: string;
  unavailabilityType: 'DAY_OFF' | 'VACATION';
  unavailabilityStartDate: string;
  unavailabilityEndDate: string;
  activityStartDate: string;
  activityEndDate: string;
  gapDays: number | null;
}

interface EvaluateAvailabilityConflictsResult {
  hasWarnings: boolean;
  riskDays: number;
  warnings: AvailabilityWarning[];
}
``` 

## Observações de implementação
- Comparações devem ser feitas em data civil (dia), sem hora.
- Ordenar avisos por severidade/tipo e data para exibição consistente.
- Mensagens em pt-BR; nomes técnicos em inglês.
