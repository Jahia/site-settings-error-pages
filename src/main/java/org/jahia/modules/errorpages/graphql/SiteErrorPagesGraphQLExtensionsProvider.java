package org.jahia.modules.errorpages.graphql;

import org.jahia.modules.graphql.provider.dxm.DXGraphQLExtensionsProvider;
import org.osgi.service.component.annotations.Component;

/** Tells the GraphQL provider to read the {@code @GraphQLTypeExtension} classes of this bundle. */
@Component(service = DXGraphQLExtensionsProvider.class, immediate = true)
public class SiteErrorPagesGraphQLExtensionsProvider implements DXGraphQLExtensionsProvider {
}
