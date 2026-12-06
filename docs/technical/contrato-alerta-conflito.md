# Contrato da Regra de Alerta de Conflito (MVP)

## Objetivo
Definir o contrato funcional/tÃ©cnico da validaÃ§Ã£o que gera **avisos nÃ£o bloqueantes** quando uma atividade Ã© atribuÃ­da a uma pessoa com folga/fÃ©rias conflitante ou prÃ³xima.

## PrincÃ­pios
- O alerta Ã© **informativo** (nÃ£o bloqueia salvar).
- A validaÃ§Ã£o roda no servidor (fonte de verdade) e pode ser espelhada no cliente para UX.
- A validaÃ§Ã£o deve ser determinÃ­stica e coberta por testes.

## Entradas

### AvaliaÃ§Ã£o de atribuiÃ§Ã£o (create/update de atividade)
```json
{
  "assigneeMemberId": "uuid",
  "activityStartDate": "2026-12-10",
  "activityEndDate": "2026-12-20",
  "activityId": "uuid-opcional"
}
```

**Campos**
- `assigneeMemberId` (obrigatÃ³rio): pessoa responsÃ¡vel.
- `activityStartDate` (obrigatÃ³rio, `YYYY-MM-DD`).
- `activityEndDate` (obrigatÃ³rio, `YYYY-MM-DD`).
- `activityId` (opcional): usado em ediÃ§Ã£o (nÃ£o afeta conflitos com indisponibilidades, mas manter no contrato para evoluÃ§Ã£o).

### ConfiguraÃ§Ã£o usada
- `availability_risk_days` (`N`, inteiro `>= 0`, padrÃ£o `3`)

## PrÃ©-condiÃ§Ãµes
- `activityStartDate <= activityEndDate` (senÃ£o erro de validaÃ§Ã£o).
- ResponsÃ¡vel existente.
- `availability_risk_days` vÃ¡lido (inteiro >= 0).

## Regras

### R1 â€” Conflito direto (sobreposiÃ§Ã£o)
Existe conflito direto quando a atividade e a indisponibilidade se sobrepÃµem em ao menos 1 dia:

`activityStartDate <= unavailabilityEndDate` **E** `activityEndDate >= unavailabilityStartDate`

Tipo: `DIRECT_CONFLICT`

### R2 â€” Risco prÃ³ximo (fim da atividade perto do inÃ­cio da indisponibilidade)
Existe risco prÃ³ximo quando a atividade termina antes da indisponibilidade comeÃ§ar, mas dentro do limite `N`:

`gapDays = days(unavailabilityStartDate - activityEndDate)`
`0 <= gapDays <= N`

Tipo: `NEAR_END_RISK`

**ObservaÃ§Ãµes**
- `gapDays = 0` significa que a atividade termina no mesmo dia em que a indisponibilidade comeÃ§a (considerar risco).
- Se houver sobreposiÃ§Ã£o (R1), nÃ£o classificar como R2 para o mesmo registro (R1 jÃ¡ Ã© mais forte).
- Avaliar todos os registros de indisponibilidade da pessoa (`DAY_OFF` e `VACATION`).

## SaÃ­da (contrato)

```json
{
  "hasWarnings": true,
  "riskDays": 3,
  "warnings": [
    {
      "type": "DIRECT_CONFLICT",
      "severity": "warning",
      "message": "A atividade conflita com fÃ©rias da pessoa.",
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
      "message": "A atividade termina 2 dia(s) antes do inÃ­cio de uma folga.",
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
1. UsuÃ¡rio preenche atividade e seleciona responsÃ¡vel/datas.
2. Frontend consulta validaÃ§Ã£o (ou recebe no submit) e exibe avisos.
3. UsuÃ¡rio pode:
   - ajustar datas/responsÃ¡vel; ou
   - **confirmar e salvar mesmo assim**.
4. Backend pode recalcular na persistÃªncia e registrar/retornar avisos, mas **nÃ£o deve bloquear** por R1/R2.

## Erros (diferentes de aviso)
Erros bloqueantes (validaÃ§Ã£o de dados), nÃ£o alerta de conflito:
- datas invÃ¡lidas (`start > end`)
- responsÃ¡vel inexistente
- campos obrigatÃ³rios ausentes
- configuraÃ§Ã£o `availability_risk_days` invÃ¡lida

## Casos de teste mÃ­nimos (obrigatÃ³rios na implementaÃ§Ã£o)
1. **Sem conflito**: atividade termina muito antes da indisponibilidade (`gapDays > N`) -> sem avisos.
2. **Conflito direto**: sobreposiÃ§Ã£o parcial -> `DIRECT_CONFLICT`.
3. **Conflito direto**: atividade contÃ©m totalmente a indisponibilidade -> `DIRECT_CONFLICT`.
4. **Risco prÃ³ximo**: `gapDays == N` -> `NEAR_END_RISK`.
5. **Risco prÃ³ximo**: `gapDays == 0` -> `NEAR_END_RISK`.
6. **Limite**: `gapDays == N + 1` -> sem aviso.
7. **MÃºltiplos registros**: retorna todos os avisos relevantes.
8. **Tipo folga e fÃ©rias**: ambos avaliados.
9. **ConfiguraÃ§Ã£o alterada**: mudar `N` altera resultado.
10. **Datas invÃ¡lidas**: retorna erro de validaÃ§Ã£o (nÃ£o aviso).

## Pseudo-contrato de serviÃ§o (implementaÃ§Ã£o futura)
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

## ObservaÃ§Ãµes de implementaÃ§Ã£o
- ComparaÃ§Ãµes devem ser feitas em data civil (dia), sem hora.
- Ordenar avisos por severidade/tipo e data para exibiÃ§Ã£o consistente.
- Mensagens em pt-BR; nomes tÃ©cnicos em inglÃªs.
