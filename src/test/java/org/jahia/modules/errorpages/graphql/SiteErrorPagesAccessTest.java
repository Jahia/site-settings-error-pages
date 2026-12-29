package org.jahia.modules.errorpages.graphql;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.when;

import javax.jcr.RepositoryException;
import org.jahia.modules.graphql.provider.dxm.DataFetchingException;
import org.jahia.services.content.JCRNodeWrapper;
import org.jahia.services.content.JCRSessionWrapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class SiteErrorPagesAccessTest {

    @Mock
    private JCRSessionWrapper session;
    @Mock
    private JCRNodeWrapper site;

    @BeforeEach
    void setUp() throws RepositoryException {
        lenient().when(session.nodeExists("/sites/acme")).thenReturn(true);
        lenient().when(session.getNode("/sites/acme")).thenReturn(site);
        lenient().when(site.isNodeType("jnt:virtualsite")).thenReturn(true);
        lenient().when(site.hasPermission("siteAdministrationAccess")).thenReturn(true);
    }

    @Test
    void returnsThePathOfASiteThatTheCallerAdministers() throws Exception {
        assertThat(SiteErrorPagesAccess.checkSite(session, "acme", "siteAdministrationAccess")).isEqualTo("/sites/acme");
    }

    @Test
    void refusesACallerWhoMissesOneOfThePermissions() {
        assertThatThrownBy(() -> SiteErrorPagesAccess.checkSite(session, "acme", "siteAdministrationAccess", "publish"))
                .isInstanceOf(DataFetchingException.class)
                .hasMessage("Permission denied");
    }

    @Test
    void refusesANodeThatIsNotASite() throws Exception {
        when(site.isNodeType("jnt:virtualsite")).thenReturn(false);

        assertThatThrownBy(() -> SiteErrorPagesAccess.checkSite(session, "acme")).hasMessage("Permission denied");
    }

    @ParameterizedTest
    @NullSource
    @ValueSource(strings = {"", "unknown", "acme/home", "..", "a' or '1'='1"})
    void givesTheSameAnswerForASiteThatCannotExistOrDoesNotExist(String siteKey) {
        assertThatThrownBy(() -> SiteErrorPagesAccess.checkSite(session, siteKey)).hasMessage("Permission denied");
    }
}
