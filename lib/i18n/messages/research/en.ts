/** The Research page, its area cards and the diagram of how the areas connect. */
export const en = {
  metaTitle: "Research areas",
  metaDescription:
    "The areas the Centre works in, the projects running inside each, and the people who work across them.",
  crumb: "Research",
  eyebrow: "Research",
  title: "Research areas",
  description:
    "The strands the Centre's work is organised into. Each area gathers its own projects, publications and people; the diagram below shows where those strands meet.",
  noun: { singular: "research area", plural: "research areas" },
  emptyTitle: "No research areas to show",
  emptyText: "There are no research areas to show right now.",
  graphEyebrow: "The shape of the work",
  graphTitle: "How the areas connect",
  graphLines:
    "Every research area is a node; every line is a project, joining an area to one of the people working on it. A person sitting between two areas works across both — which is the fact this diagram exists to show.",
  graphBare:
    "Every research area below is a node, and a line would be a project joining an area to one of the people working on it. Nothing joins them yet, so the areas are drawn on their own.",
  graphLabel: "How the research areas connect",
  projectCount: { one: "{count} project", other: "{count} projects" },
  publicationCount: { one: "{count} publication", other: "{count} publications" },
  areaDetail: "{projects}, {publications}",
  notes: {
    capped:
      "The diagram draws {drawn} of {total} published projects that belong to an area, chosen featured-first and then most recently started. Every project is listed on the projects page.",
    noTeam: {
      one: "{count} project in this diagram has no published team member yet, so it draws no line — an area can therefore carry fewer connections here than the number of projects on its card.",
      other:
        "{count} projects in this diagram have no published team member yet, so they draw no line — an area can therefore carry fewer connections here than the number of projects on its card."
    },
    peopleOmitted: {
      one: "Each project shows at most {max} of its team, so {count} person working on these projects is not drawn. Each project page lists its full team.",
      other:
        "Each project shows at most {max} of its team, so {count} people working on these projects are not drawn. Each project page lists its full team."
    },
    areasCapped: "{drawn} of {total} research areas are drawn.",
    noProjectsOneArea: "No project is listed under this research area, so there are no links to draw.",
    noProjectsAreas: "No project is listed under these research areas, so there are no links to draw.",
    noTeamOneArea: {
      one: "{count} published project belongs to this area, but no published, visible person is on its team, so there are no links to draw.",
      other:
        "{count} published projects belong to this area, but no published, visible person is on any of their teams, so there are no links to draw."
    },
    noTeamAreas: {
      one: "{count} published project belongs to these areas, but no published, visible person is on its team, so there are no links to draw.",
      other:
        "{count} published projects belong to these areas, but no published, visible person is on any of their teams, so there are no links to draw."
    }
  },
  card: {
    projects: "Projects",
    publications: "Publications",
    explore: "Explore this area"
  },
  graph: {
    kinds: { area: "research area", collaborator: "collaborator" },
    onProject: "{person} on {project}",
    throughProject: "{area} through {project}",
    defaultLabel: "Research areas and their collaborators",
    emptyTitle: "No research graph to show",
    emptyText: "There are no research areas to show right now.",
    listLabel: "{label} — every node as a list",
    scrollLabel: "{label} — scrollable diagram",
    kindSuffix: " — {kind}",
    detailSuffix: ", {detail}",
    connected: ". Connected to: {links}.",
    notConnected: ". Not connected to anything else in this graph.",
    linkSeparator: "; ",
    nodeConnections: { one: ", {count} connection in this graph", other: ", {count} connections in this graph" },
    legendAreas: { one: "{count} research area", other: "{count} research areas" },
    legendSized: ", sized by how many collaborations each carries",
    legendSame: ", all drawn the same size because none has a connection yet",
    legendCollaborators: { one: "{count} collaborator", other: "{count} collaborators" },
    legendLines: "; every line is a project",
    keyboardHint: "Tab into the diagram, then use the arrow keys to move between nodes.",
    noLines: "Nothing in this data joins one node to another, so no line is drawn."
  },
  index: {
    titleThree: "Three ways into every craft.",
    deck: "Each area gathers its own projects, publications and people.",
    area: "Area {number}",
    projects: { one: "project", other: "projects" },
    publications: { one: "publication", other: "publications" },
    projectsLabel: { one: "{count} project in this area", other: "{count} projects in this area" },
    publicationsLabel: { one: "{count} publication in this area", other: "{count} publications in this area" },
    scienceName: "KalaVigyan",
    scienceTitle: "The science of craft",
    scienceText: "What each material does and why, read on KalaVigyan."
  }
};
