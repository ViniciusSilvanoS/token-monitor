# Continuidade do fork

## Estado

A versão pessoal 0.110.1 substitui o PowerShell de inicialização por um agente C# compilado no empacotamento. A proteção de credenciais no Windows usa Electron safeStorage. As verificações de segurança locais e o workflow de revisão são consultivos. Consulte [segurança do fork](fork-security.md).

## Validação realizada

Lint, typecheck, teste de credenciais, compilação do agente e geração do instalador Windows passaram. A verificação do pacote confirmou o hash do tokscale fixado. A suíte completa apresentou falhas nos testes de watcher, incluindo atribuição de exclusões do Copilot e descoberta de arquivos na inicialização. Esses testes precisam de investigação. A auditoria npm relatou avisos moderados de semver e electron-updater. Avaliar atualização compatível sem aplicar correções forçadas.

## Próxima sessão

1. Consultar o status do Git e as verificações do PR integrado.
2. Investigar as falhas de watcher e avaliar os avisos de dependências.
3. Validar em ambiente Windows de teste o login, os modos de inicialização, migração e desinstalação, com antivírus ativo.
4. Confirmar o comportamento de safeStorage e a recuperação de dados antes de distribuir.

O instalador de validação foi gerado localmente e não foi instalado. Os executáveis ainda não têm assinatura digital. Não há garantia de ausência de falsos positivos. A assinatura e a validação prática permanecem pendentes.

## Desenvolvimento

O proprietário pode modificar o fork livremente. As verificações locais informam riscos e a revisão de distribuição verifica os componentes empacotados. Preserve o remoto upstream e revise integrações conforme o risco.

## Falhas herdadas

Na preparação do PR, os testes de mainWindowHibernate, edgeDockResetMotion, notchExperimental, nativeTooltips e settingResets foram executados também no commit anterior bfc796de. Nesse baseline, 44 de 62 testes falharam. Investigar separadamente a divergência entre testes e interfaces herdadas. O alinhamento da versão do Worker foi corrigido neste PR.
