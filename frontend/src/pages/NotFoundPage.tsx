import { Link } from 'react-router';
import { PageHeading } from '../components/ui';

export function NotFoundPage() {
  return (
    <div>
      <PageHeading description="O endereço acessado não existe neste painel.">
        Página não encontrada
      </PageHeading>
      <Link className="text-sm font-semibold text-signal underline" to="/projects">
        Voltar para projetos
      </Link>
    </div>
  );
}
