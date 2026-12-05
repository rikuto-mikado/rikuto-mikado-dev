import type { ShellText } from '../../data/shellText'
import type { ProjectItem, UiText } from '../../data/translations'
import { DocBody, DocTitle, ExternalLink, PrevNext, SectionHeading, SpecTable } from '../doc/Doc'

interface ProjectViewProps {
  project: ProjectItem
  projects: ProjectItem[]
  ui: UiText
  shell: ShellText
}

/** projects/<id>.md: overview, spec table and links. */
export default function ProjectView({ project, projects, ui, shell }: ProjectViewProps) {
  const index = projects.indexOf(project)
  const prev = projects[index - 1]
  const next = projects[index + 1]

  return (
    <DocBody>
      <DocTitle title={project.title} kicker={project.category} aside={project.period} />

      <p className="prose-body max-w-[64ch] border-t border-line pt-8">{project.description}</p>

      <SectionHeading>{ui.projectStack}</SectionHeading>
      <SpecTable rows={project.stack.map((row) => [row.label, row.value])} />

      <div className="mt-8 flex flex-wrap gap-x-8 gap-y-3 border-t border-line-soft pt-5">
        <ExternalLink href={project.githubUrl} hint={shell.opensNewTab}>
          {ui.projectSource.toLowerCase()}
        </ExternalLink>
        {project.demoUrl && (
          <ExternalLink href={project.demoUrl} hint={shell.opensNewTab}>
            {ui.projectDemo.toLowerCase()}
          </ExternalLink>
        )}
      </div>

      <PrevNext
        prev={prev && { to: { view: 'project', id: prev.id }, label: prev.title, caption: 'prev' }}
        next={next && { to: { view: 'project', id: next.id }, label: next.title, caption: 'next' }}
      />
    </DocBody>
  )
}
