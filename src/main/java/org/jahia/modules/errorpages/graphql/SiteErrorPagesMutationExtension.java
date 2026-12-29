package org.jahia.modules.errorpages.graphql;

import graphql.annotations.annotationTypes.GraphQLDescription;
import graphql.annotations.annotationTypes.GraphQLField;
import graphql.annotations.annotationTypes.GraphQLName;
import graphql.annotations.annotationTypes.GraphQLTypeExtension;
import org.jahia.modules.graphql.provider.dxm.DXGraphQLProvider;

/**
 * Adds the single field {@code siteErrorPages} to the root mutation. It holds the operations of the module.
 */
@GraphQLTypeExtension(DXGraphQLProvider.Mutation.class)
public final class SiteErrorPagesMutationExtension {

    private SiteErrorPagesMutationExtension() {
    }

    @GraphQLField
    @GraphQLName("siteErrorPages")
    @GraphQLDescription("The error pages of a site")
    public static SiteErrorPagesMutation siteErrorPages() {
        return new SiteErrorPagesMutation();
    }
}
