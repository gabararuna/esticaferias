# Numera Ecosystem — Constituição Visual e Editorial (Unslop & Design Engineering)

Padrão inegociável de interface, tipografia e microcopy para todo o ecossistema Numera:
Site Principal (`numera`), Calculadoras (`remunera`, `habita`, `mega`, `mobi`, `esticaferias`) e Aplicativos (`monno`, `cronos`, `nyot`).

Preservação obrigatória: nenhuma revisão visual ou editorial pode alterar fórmulas de cálculo, regras de negócio, schemas, rotas ou contratos de dados.

---

## 1. Ritmo Tipográfico e Equilíbrio de Linhas (Regra Crítica)
- Proibido deixar quebras de linha desproporcionais ("degraus" visuais) em títulos, subtítulos, cards, modais, tooltips ou empty states.
- Combine sempre **copywriting + medida CSS**:
  - Ajuste o texto para que linhas consecutivas tenham comprimentos visualmente harmônicos e sem palavras órfãs.
  - Aplique `text-wrap: balance` (`text-balance`) em todos os headings (`h1`–`h4`) e em blocos internos (`display: block`) dentro de headings multi-linha.
  - Aplique `text-wrap: pretty` (`text-pretty`) em parágrafos, descrições de cards, respostas de FAQ e textos auxiliares.
  - Defina largura máxima explícita em `ch` (ex.: `max-w-[18ch]` a `max-w-[29ch]` em headings, `max-w-[48ch]` a `max-w-[60ch]` em parágrafos) compatível com a escala responsiva.
- Em títulos compostos por duas frases empilhadas (como o Hero principal), ambas as linhas devem manter proporção visual equivalente em todos os breakpoints (`sm`, `md`, `lg`, `xl`).

## 2. Proibição Absoluta de Travessões (`—` e `–`)
- É proibido usar em-dash (`—`) ou en-dash (`–`) em qualquer texto de interface: headings, subtítulos, labels, placeholders, tooltips, alertas, mensagens de status, SEO/noscript e documentos legais exibidos ao usuário.
- Substitua por ponto final (`.`), vírgula (`,`), dois-pontos (`:`), separador de metadado (`·`) ou reescreva a frase de forma direta.
- Verificação obrigatória antes de concluir qualquer projeto: `grep -rn "—\|–" src/ index.html public/` deve retornar **zero ocorrências** em textos visíveis.

## 3. Zero Botsplaining, Filler e Adjetivos de IA
- Elimine jargões vazios e clichês de texto gerado por IA:
  - "atingir o ápice", "solução completa e intuitiva", "de forma inteligente", "planejamento inteligente", "crescer com tecnologia", "descubra como podemos ajudar", "sem funcionalidade desnecessária" (quando redundante), "aprendizado que cola", "documento esquecido na gaveta".
- Proibidos adjetivos vazios de IA: `revolucionário`, `robusto`, `descomplicado`, `inteligente`, `perfeito`.
- Escreva em linguagem técnica, concreta e concisa, adequada a engenharia, dados e finanças.
- Não repita o mesmo aviso ou SLA em múltiplos cards na mesma dobra.

## 4. Limpeza de Superfície Visual (Anti-Slop UI)
- **Zero badges eyebrow decorativos com bolinha verde estática** (ex.: `• ENGENHARIA, DADOS & ECOSSISTEMA` em pílula) quando não indicarem status operacional em tempo real. Substitua por hierarquia tipográfica limpa (`.label-ui text-fg-3`).
- **Cor semântica reservada**: `bg-positive` / `text-positive-fg` apenas para deltas positivos ou status vivo real; nunca para bullets genéricos, marcadores decorativos de lista ou indicadores estáticos em cards de produto.
- **Sem caixas decorativas atrás de ícones**: remova molduras quadradas (`bg-sunken border rounded-icon`) desnecessárias em volta de marcas e ícones quando o ícone pode alinhar diretamente à tipografia.
- **Sem excesso de containers aninhados**: achate sub-cards redundantes dentro de cards usando divisórias sutis (`border-fg/10` / `divide-x`) e espaço em branco.
- **Sem bordas grossas coloridas laterais nem gradientes artificiais**.
- **Alinhamento óptico rigoroso** entre colunas, ícones, botões, grids e números tabulares (`.num`).

## 5. Diretrizes de Copywriting de Conversão (Sem Slop)

Unir design editorial maduro (sem slop e sem travessões) com copywriting orientado à conversão (nível Stripe, Linear e Vercel). O texto deve falar direto com quem decide ou usa o produto, nunca soar como documentação fria de sistema.

1. **Dor -> Mecanismo -> Resultado Concreto**:
   - Nunca venda apenas a feature técnica ("Sistemas internos, automações e painéis"). Venda o alívio da dor e o ganho financeiro ou de tempo ("Pare de perder horas cruzando planilhas manuais. Estruturamos sua operação com sistemas próprios e dados confiáveis em tempo real.").
   - Deixe claro o custo de não agir versus o impacto concreto da solução.
2. **Headlines com Tensão e Clareza (Sem Clichê de IA)**:
   - Evite slogans vazios ("Faça atingir o ápice") e também rótulos secos de documentação ("Projetos entregues", "Frentes de atuação").
   - Use promessas específicas, diretas e orientadas a resultado ("Menos planilha e retrabalho. Mais controle na operação."), sempre respeitando o equilíbrio visual de linhas (`max-w` em `ch` + `text-wrap: balance`, sem degraus entre linhas).
3. **Prova de Valor e Microcopy que Converte**:
   - Nos produtos B2C/SaaS (`remunera`, as 5 Calculadoras, `monno`, `cronos`, `nyot`), desperte curiosidade, mostre o ganho em segundos e reduza a fricção do clique ("Descubra quanto sobra no bolso de verdade ao comparar CLT, PJ e concurso" em vez de "Calculadora trabalhista").
   - CTAs devem comunicar ganho imediato ("Mapear meu gargalo", "Simular agora", "Abrir agora", "Chamar no WhatsApp"), nunca verbos burocráticos ("Enviar", "Ver escopo", "Acessar").
4. **Trava Anti-Slop Mantida**:
   - Continuam terminantemente proibidos: travessões (`—` e `–`), adjetivos vazios de IA (`revolucionário`, `robusto`, `descomplicado`, `inteligente`, `perfeito`), botsplaining e degraus desproporcionais entre linhas de texto.

## 6. Protocolo de Revisão por Projeto
1. Auditoria (`grep` de `—`/`–` + inspeção completa de copy e layout) -> tabela **Antes -> Depois**.
2. Aprovação explícita ("OK") antes de editar código.
3. Aplicação preservando 100% da lógica de negócio + `npm run build` / `tsc` / lint sem erros + atualização do `UNSLOP_PROGRESS.md`.
