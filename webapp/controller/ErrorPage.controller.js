sap.ui.define([
	"zhcm/ux/chatbox/controller/BaseController"
], function (BaseController) {
	"use strict";

	return BaseController.extend("zhcm.ux.chatbox.controller.ErrorPage", {

		/**
		 * Navigates to the worklist when the link is pressed
		 * @public
		 */
		onLinkPressed: function () {
			this.getRouter().navTo("myovertimerequest");
		}

	});

});