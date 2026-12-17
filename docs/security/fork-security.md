# Segurança do fork pessoal

## Inicialização Windows

O modo IA registra o agente nativo pelo mecanismo de login do Electron. O agente observa janelas de Claude, Codex e VS Code a cada cinco segundos, inicia o aplicativo uma vez e encerra. O modo manual e o modo login continuam disponíveis. O usuário pode desativar a entrada no Windows. O agente exige que o executável esteja na pasta da instalação.

## Dados

No Windows empacotado, novas gravações de credenciais usam safeStorage. O leitor aceita o formato legado e a inicialização converte o arquivo legado quando a proteção está disponível. A disponibilidade depende da proteção do usuário do Windows. Outros sistemas e ferramentas de linha de comando mantêm o formato anterior e não devem abrir um armazenamento já criptografado.

## Verificações

Execute npm run security:quick para mudanças locais e npm run security:full para uma revisão geral. São verificações heurísticas consultivas. npm run security:build -- caminho verifica a presença do agente no pacote e mostra seu hash. Revise dependências e o pacote antes de distribuir. Os scripts não certificam ausência de malware.

## Desenvolvimento e upstream

Mudanças de interface e integrações legítimas podem continuar. Revise novos acessos a dados, rede, processos, executáveis e inicialização conforme o risco. Registre justificativas específicas em security/policy.json e acrescente testes quando alterar limites de confiança. Compare alterações do upstream antes de integrar. Preserve os canais de atualização pessoais separados.

## Incidente de dezembro de 2026

O Kaspersky detectou HEUR:Trojan.WinLNK.Powecod.a no atalho de inicialização. A hipótese de falso positivo permanece sem confirmação do fornecedor. O agente substitui o mecanismo anterior. Não restaure o atalho nem crie exclusões no antivírus. Guarde relatórios pessoais fora do Git. Encaminhe amostras ao fornecedor mediante decisão do proprietário.

## Distribuição

Verifique dependências com npm audit, confira hashes de binários fixados no manifesto e compare o conteúdo do instalador com a versão compilada. Assinatura digital pode ser adicionada quando houver certificado. Registre versão, commit e hashes de cada entrega. Não há garantia de ausência de alertas de antivírus.

## Entrega pessoal

No Windows, npm run release:personal gera o instalador NSIS em dist/personal e valida a presença do agente e o hash do tokscale. Requer o binário fixado de tokscale previamente preparado pelo fluxo normal do projeto. O comando não instala o aplicativo. Execute npm run security:deps para consultar avisos de dependências. Avisos devem ser avaliados antes de distribuir. A automação do GitHub é consultiva e não altera configurações de proteção de branches.

A migração de credenciais Windows usa a conta do sistema operacional. Backups antigos em texto simples permanecem sob responsabilidade do proprietário. A assinatura digital depende de certificado próprio. O agente reconhece processos pelos nomes e presença de janela. Nomes podem ser imitados, portanto o reconhecimento não comprova a identidade do aplicativo.
